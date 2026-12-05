import User from "../models/user.js";

const ADDRESS_FIELDS = [
  "label",
  "houseNumber",
  "street",
  "city",
  "state",
  "pincode",
  "landmark",
  "isDefault",
];
const REQUIRED_ADDRESS_FIELDS = ["houseNumber", "street", "city", "state", "pincode"];
const ADDRESS_LABELS = ["Home", "Work", "Other"];

const validateAddress = (input, { partial = false } = {}) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return "Address must be a JSON object.";
  }

  const unknownFields = Object.keys(input).filter((key) => !ADDRESS_FIELDS.includes(key));
  if (unknownFields.length) return "Address contains unsupported fields.";

  if (partial && Object.keys(input).length === 0) {
    return "Provide at least one address field to update.";
  }

  for (const field of partial ? Object.keys(input) : REQUIRED_ADDRESS_FIELDS) {
    if (field === "isDefault") continue;
    const value = input[field];
    if (typeof value !== "string" || (!value.trim() && field !== "landmark")) {
      return `${field} must be a non-empty string.`;
    }
  }

  for (const field of Object.keys(input)) {
    if (field !== "isDefault" && typeof input[field] !== "string") {
      return `${field} must be a string.`;
    }
  }

  if (input.label !== undefined &&
      (typeof input.label !== "string" || !ADDRESS_LABELS.includes(input.label))) {
    return "Address label must be Home, Work, or Other.";
  }

  if (input.pincode !== undefined &&
      (typeof input.pincode !== "string" || !/^[1-9][0-9]{5}$/.test(input.pincode.trim()))) {
    return "Please provide a valid 6-digit PIN code.";
  }

  if (input.isDefault !== undefined && typeof input.isDefault !== "boolean") {
    return "isDefault must be a boolean.";
  }

  return null;
};

const findCustomer = (userId) => User.findOne({ _id: userId, role: "customer" });

const normalizeAddress = (input) => {
  const address = {};
  for (const field of ADDRESS_FIELDS) {
    if (input[field] !== undefined) {
      address[field] = typeof input[field] === "string" ? input[field].trim() : input[field];
    }
  }
  return address;
};

const normalizeDefaultAddress = (customer, preferredAddressId = null) => {
  const selected =
    customer.addresses.id(preferredAddressId) ||
    customer.addresses.find((address) => address.isDefault) ||
    customer.addresses[0];

  customer.addresses.forEach((address) => {
    address.isDefault = Boolean(selected && address._id.equals(selected._id));
  });
};
// @desc    Get customer profile
// @route   GET /api/customer/profile
// @access  Private (Customer)

export const getCustomerProfile = async (req, res) => {
  try {
    const customer = await findCustomer(req.user._id);

    if (!customer || customer.role !== "customer") {
      return res.status(404).json({
        success: false,
        message: "Customer profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer profile fetched successfully.",
      data: {
        id: customer._id,
        fullName: customer.fullName,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
        accountStatus: customer.accountStatus,
        createdAt: customer.createdAt,
      },
    });
  } catch (error) {
    console.error("Get Customer Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching customer profile.",
    });
  }
};

// @desc    Update customer profile
// @route   PUT /api/customer/profile
// @access  Private (Customer)

export const updateCustomerProfile = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body) || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one profile field to update.",
      });
    }
    const { fullName, phone } = req.body;

    const customer = await findCustomer(req.user._id);

    if (!customer || customer.role !== "customer") {
      return res.status(404).json({
        success: false,
        message: "Customer profile not found.",
      });
    }

    if (fullName !== undefined) {
      if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.trim().length > 100) {
        return res.status(400).json({
          success: false,
          message: "Full name must be between 2 and 100 characters.",
        });
      }

      customer.fullName = fullName.trim();
    }

    if (phone !== undefined) {
      if (typeof phone !== "string" || !/^\+?[0-9]{7,15}$/.test(phone.trim())) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid phone number.",
        });
      }

      customer.phone = phone.trim();
    }

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Customer profile updated successfully.",
      data: {
        id: customer._id,
        fullName: customer.fullName,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
      },
    });
  } catch (error) {
    console.error("Update Customer Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating customer profile.",
    });
  }
};


// @desc    Add customer address
// @route   POST /api/customer/addresses
// @access  Private (Customer)

export const addCustomerAddress = async (req, res) => {
  try {
    const validationError = validateAddress(req.body);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const customer = await findCustomer(req.user._id);

    if (!customer || customer.role !== "customer") {
      return res.status(404).json({
        success: false,
        message: "Customer profile not found.",
      });
    }

    // First address becomes default automatically
    const makeDefault = customer.addresses.length === 0 || req.body.isDefault === true;

    customer.addresses.push({
      label: "Home",
      ...normalizeAddress(req.body),
      isDefault: makeDefault,
    });
    normalizeDefaultAddress(
      customer,
      makeDefault ? customer.addresses[customer.addresses.length - 1]._id : null,
    );

    await customer.save();

    const addedAddress =
      customer.addresses[customer.addresses.length - 1];

    return res.status(201).json({
      success: true,
      message: "Customer address added successfully.",
      data: addedAddress,
    });

  } catch (error) {
    console.error("Add Customer Address Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while adding customer address.",
    });
  }
};

// @desc    Get all customer addresses
// @route   GET /api/customer/addresses
// @access  Private (Customer)
export const getCustomerAddresses = async (req, res) => {
  try {
    const customer = await findCustomer(req.user._id);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer profile not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Customer addresses fetched successfully.",
      data: customer.addresses,
    });
  } catch (error) {
    console.error("Get Customer Addresses Error:", error);
    return res.status(500).json({ success: false, message: "Server error while fetching customer addresses." });
  }
};

// @desc    Update a customer address
// @route   PUT /api/customer/addresses/:id
// @access  Private (Customer)
export const updateCustomerAddress = async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid address ID." });
    }

    const validationError = validateAddress(req.body, { partial: true });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const customer = await findCustomer(req.user._id);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer profile not found." });
    }

    const address = customer.addresses.id(req.params.id);
    if (!address) {
      return res.status(404).json({ success: false, message: "Customer address not found." });
    }

    const updates = normalizeAddress(req.body);
    for (const [field, value] of Object.entries(updates)) {
      address[field] = value;
    }

    let preferredDefaultId = req.body.isDefault === true ? address._id : null;
    if (req.body.isDefault === false && address.isDefault) {
      preferredDefaultId =
        customer.addresses.find((item) => !item._id.equals(address._id))?._id ?? address._id;
    }
    normalizeDefaultAddress(customer, preferredDefaultId);

    await customer.save();
    return res.status(200).json({
      success: true,
      message: "Customer address updated successfully.",
      data: address,
    });
  } catch (error) {
    console.error("Update Customer Address Error:", error);
    return res.status(500).json({ success: false, message: "Server error while updating customer address." });
  }
};

// @desc    Delete a customer address
// @route   DELETE /api/customer/addresses/:id
// @access  Private (Customer)
export const deleteCustomerAddress = async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid address ID." });
    }

    const customer = await findCustomer(req.user._id);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer profile not found." });
    }

    const address = customer.addresses.id(req.params.id);
    if (!address) {
      return res.status(404).json({ success: false, message: "Customer address not found." });
    }

    const wasDefault = address.isDefault;
    address.deleteOne();
    if (customer.addresses.length > 0) {
      normalizeDefaultAddress(customer, wasDefault ? null : undefined);
    }

    await customer.save();
    return res.status(200).json({
      success: true,
      message: "Customer address deleted successfully.",
      data: {
        defaultAddressId: wasDefault
          ? customer.addresses.find((item) => item.isDefault)?._id ?? null
          : undefined,
      },
    });
  } catch (error) {
    console.error("Delete Customer Address Error:", error);
    return res.status(500).json({ success: false, message: "Server error while deleting customer address." });
  }
};
