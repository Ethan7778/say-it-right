type MessengerPayload = {
  recipient: { id: string };
  message: { text: string };
};

export async function sendMessengerText(
  recipientId: string,
  text: string
): Promise<void> {
  const accessToken = process.env.FB_PAGE_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error("Missing FB_PAGE_ACCESS_TOKEN");
  }

  const payload: MessengerPayload = {
    recipient: { id: recipientId },
    message: { text }
  };

  const response = await fetch(
    `https://graph.facebook.com/v20.0/me/messages?access_token=${accessToken}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Messenger Send API error: ${response.status} ${errorText}`);
  }
}
