
const axios = require("axios");
const { randomUUID } = require("crypto");

const MOOLRE_URL = "https://api.moolre.com/open/sms/send";

const MOOLRE_SMS_VASKEY = process.env.MOOLRE_SMS_VASKEY;
const SENDER_ID = process.env.MOOLRE_SENDER_ID || "CediMart";

// Normalize Ghanaian phone numbers
const formatPhoneNumber = (phone) => {
  const cleaned = String(phone).replace(/[\s()-]/g, "");

  // Already in international format
  if (cleaned.startsWith("+233")) {
    return cleaned.slice(1);
  }

  // International format without +
  if (cleaned.startsWith("233")) {
    return cleaned;
  }

  // Local Ghanaian format
  if (cleaned.startsWith("0")) {
    return "233" + cleaned.slice(1);
  }

  // Number without leading zero or country code
  return "233" + cleaned;
};

const sendSMS = async (phoneNumber, message) => {
  try {
    if (!MOOLRE_SMS_VASKEY) {
      throw new Error("Moolre SMS VAS key is not configured");
    }

    if (!phoneNumber || !message) {
      throw new Error("Phone number and message are required");
    }

    const formattedPhone = formatPhoneNumber(phoneNumber);

    // Basic Ghanaian number validation
    if (!/^233\d{9}$/.test(formattedPhone)) {
      throw new Error("Invalid Ghanaian phone number");
    }

    const smsReference = `CEDI_${randomUUID()}`;

    const response = await axios.post(
      MOOLRE_URL,
      {
        type: 1,
        senderid: SENDER_ID,
        messages: [
          {
            recipient: formattedPhone,
            message: message,
            ref: smsReference,
          },
        ],
      },
      {
        headers: {
          "Content-Type": "application/json",
          "X-API-VASKEY": MOOLRE_SMS_VASKEY,
        },
        timeout: 15000,
      }
    );

    const result = response.data;

    // Moolre uses status: 1 for successful acceptance
    if (result.status !== 1) {
      console.error("Moolre SMS rejected:", {
        code: result.code,
        message: result.message,
      });

      return {
        success: false,
        error: result.message || "Moolre failed to accept SMS",
        data: result,
      };
    }

    console.log("SMS accepted by Moolre:", smsReference);

    return {
      success: true,
      data: result,
      reference: smsReference,
    };

  } catch (error) {
    console.error("Moolre SMS Error: ", {
      message: error.message,
      response: error.response?.data,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
    };
  }
};

module.exports = {
  sendSMS,
};
