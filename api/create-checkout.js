export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { packageName, amount, studentName, studentEmail, className } = req.body;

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
            payment_method_types: ["qrph"],
            line_items: [
              {
                currency: "PHP",
                amount: amount,
                name: packageName,
                quantity: 1
              }
            ],
            description: `${studentName} - ${className}`,
            metadata: {
              studentName,
              studentEmail,
              className,
              packageName
            }
          }
        }
      })
    });

    // Read the raw text first. If PayMongo ever returns a non-JSON body
    // (an HTML error page, a gateway timeout), response.json() would throw
    // and you would lose the reason. This way you always see it.
    const rawText = await response.text();

    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      console.log("PAYMONGO NON-JSON RESPONSE:", rawText.slice(0, 500));
      return res.status(400).json({ error: "Non-JSON response from PayMongo" });
    }

    // THIS IS THE LINE THAT MATTERS. It prints PayMongo's real reason.
    if (!response.ok) {
      console.log("PAYMONGO REJECTED CHECKOUT:", JSON.stringify(data, null, 2));
      return res.status(400).json(data);
    }

    const checkoutUrl = data?.data?.attributes?.checkout_url;

    if (!checkoutUrl) {
      console.log("PAYMONGO RESPONDED WITHOUT checkout_url:", JSON.stringify(data, null, 2));
      return res.status(400).json({ error: "No checkout_url in PayMongo response" });
    }

    console.log("CHECKOUT SESSION CREATED:", checkoutUrl);

    return res.status(200).json({ checkoutUrl });
  } catch (error) {
    console.log("CREATE-CHECKOUT THREW:", error.message);
    return res.status(500).json({ error: error.message });
  }
}
