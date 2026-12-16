// A MongoDB id is a string of exactly 24 characters (0-9, a-f)
const isId = (value) => typeof value === "string" && /^[a-f0-9]{24}$/.test(value);

// Real text, not empty and not only spaces
const isText = (value) => typeof value === "string" && value.trim() !== "";

module.exports = { isId, isText };
