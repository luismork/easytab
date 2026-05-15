// ==========================================
// EXAMPLE DATA FILE
// Replace this data with your company's business rules.
// ==========================================

const commonReasons = {
  "General Inquiry": { categories: { "System": {}, "Mobile App": {} } },
  "Complaint": { categories: { "Customer Service": {}, "Product": {} } },
  "Cancellation": {}
};

// The 'classificationData' variable powers the cascading menu in content.js
const classificationData = {
  "Technical Support": {
    reasons: {
      "System Access": {
        categories: {
          "Forgot password": {},
          "User blocked": { sub1: ["Blocked by attempts", "Administrative block"] }
        }
      },
      "Slowness": {
        categories: {
          "Loading screens": {},
          "Exporting reports": {}
        }
      }
    }
  },
  "Customer Service": {
    reasons: commonReasons
  },
  "Financial": {
    reasons: {
      "Billing": {
        categories: {
          "Duplicate invoice": {},
          "Invoice not received": {}
        }
      },
      "Refund": {}
    }
  },
  "Other Subjects": {
    reasons: {}
  }
};