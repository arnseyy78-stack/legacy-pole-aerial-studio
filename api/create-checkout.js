export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { packageName, amount, studentName, studentEmail, className } = req.body;

    const secretKey = process.env.PAYMONGO_SECRET_KEY;

    // Fail loudly rather than sending "Basic " with an empty key, which
    // PayMongo rejects with a 401 that looks nothing like the real cause.
    if (!secretKey) {
      console.log("PAYMONGO_SECRET_KEY is not set in this environment.");

      return res.status(500).json({
        error: "Payment is not configured. Please contact the studio."
      });
    }

    if (!secretKey.startsWith("sk_live_")) {
      console.log(
        "PAYMONGO_SECRET_KEY is not a live key — real payments cannot be taken. Prefix seen:",
        secretKey.slice(0, 8)
      );
    }

    const response = await fetch(
      "https://api.paymongo.com/v2/checkout_sessions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            "Basic " + Buffer.from(secretKey + ":").toString("base64")
        },
        body: JSON.stringify({
          data: {
            attributes: {
              send_email_receipt: true,
              show_description: true,
              show_line_items: true,
              success_url: "https://legacypolestudio.com/?paid=true",
              cancel_url: "https://legacypolestudio.com?dashboard=true",
              // payment_method_types is deliberately NOT set. Omitting it
              // lets PayMongo's checkout show every method the account has
              // enabled — QR Ph, BPI and UBP today, and the e-wallets
              // automatically once they clear review. Hard-coding ["qrph"]
              // was hiding the other two.
              line_items: [
                {
                  currency: "PHP",
                  amount: amount,
                  name: packageName,
                  quantity: 1
                }
              ],
              description: `${studentName} - ${className || packageName}`,
              metadata: {
                studentName,
                studentEmail,
                className,
                packageName
              }
            }
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      // The real PayMongo error goes to the log, so a failure names itself
      // instead of vanishing behind a generic message in the browser.
      console.log(
        "PayMongo checkout failed:",
        JSON.stringify({
          status: response.status,
          packageName,
          studentEmail,
          errors: data?.errors
        })
      );

      return res.status(400).json(data);
    }

    const checkoutUrl = data?.data?.attributes?.checkout_url;

    if (!checkoutUrl) {
      console.log(
        "PayMongo returned no checkout_url:",
        JSON.stringify(data).slice(0, 500)
      );

      return res
        .status(500)
        .json({ error: "PayMongo returned no checkout URL." });
    }

    return res.status(200).json({ checkoutUrl });
  } catch (error) {
    console.log("Checkout handler error:", error);

    return res.status(500).json({ error: error.message });
  }
}
