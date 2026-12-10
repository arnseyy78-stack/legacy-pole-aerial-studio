// api/create-checkout.js
//
// Creates a PayMongo Checkout Session and returns its checkout_url.
//
// Two things this version does that the original did not:
//   1. Logs PayMongo's real error on every failure path, so a rejected
//      session shows up in Vercel -> Logs -> Request Logs.
//   2. Echoes that error back in the response body (paymongoError), so the
//      reason is readable even when runtime logs are unavailable.

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { packageName, amount, studentName, studentEmail, className } = req.body;

    // Guard: without these, PayMongo rejects the request with a less
    // obvious error, and the failure looks like a payment problem.
    if (!packageName || !amount || !studentEmail) {
      console.log("CREATE-CHECKOUT MISSING FIELDS:", {
        packageName,
        amount,
        studentEmail
      });
      return res.status(400).json({
        error: "Missing required fields",
        paymongoError: { missing: { packageName, amount, studentEmail } }
      });
    }

    console.log("CREATE-CHECKOUT REQUEST:", {
      packageName,
      amount,
      studentEmail
    });

    const response = await fetch("https://api.paymongo.com/v2/checkout_sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization:
          "Basic " + Buffer.from(process.env.PAYMONGO_SECRET_KEY + ":").toString("base64")
      },
      body: JSON.stringify({
        data: {
          attributes: {
            send_email_receipt: true,
            show_description: true,
            show_line_items: true,
            success_url: "https://legacypolestudio.com/?paid=true",
            cancel_url: "https://legacypolestudio.com?dashboard=true",
            // QR Ph is the channel active on this account. Add others here
            // once PayMongo marks them Active, e.g. ["qrph", "card"].
            payment_method_types: ["qrph"],
            line_items: [
              {
                currency: "PHP",
                amount: amount,
                name: packageName,
                quantity: 1
              }
            ],
            description: `${studentName} - ${packageName}`,
            metadata: {
              studentName,
              studentEmail,
              packageName
            }
          }
        }
      })
    });

    // Read the raw text first. If PayMongo ever returns a non-JSON body
    // (an HTML error page, a gateway timeout), response.json() would throw
    // and the real reason would be lost.
    const rawText = await response.text();

    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      console.log("PAYMONGO NON-JSON RESPONSE:", rawText.slice(0, 500));
      return res.status(400).json({
        error: "Non-JSON response from PayMongo",
        paymongoError: rawText.slice(0, 500)
      });
    }

    if (!response.ok) {
      console.log("PAYMONGO REJECTED CHECKOUT:", JSON.stringify(data, null, 2));
      return res.status(400).json({
        error: "PayMongo rejected the checkout session",
        paymongoError: data
      });
    }

    const checkoutUrl = data?.data?.attributes?.checkout_url;

    if (!checkoutUrl) {
      console.log("PAYMONGO RESPONDED WITHOUT checkout_url:", JSON.stringify(data, null, 2));
      return res.status(400).json({
        error: "No checkout_url in PayMongo response",
        paymongoError: data
      });
    }

    console.log("CHECKOUT SESSION CREATED:", checkoutUrl);

    return res.status(200).json({ checkoutUrl });
  } catch (error) {
    console.log("CREATE-CHECKOUT THREW:", error.message);
    return res.status(500).json({ error: error.message });
  }
}
