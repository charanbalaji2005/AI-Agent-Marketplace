import { prisma } from "@/lib/prisma";
import groq from "@/lib/groq";

export type EventType =
  | "NEW_AGENT"
  | "FEATURE_RELEASE"
  | "MARKETPLACE_UPDATE"
  | "REFUND_STATUS"
  | "CREATOR_VERIFIED"
  | "FLASH_SALE"
  | "MAINTENANCE";

interface NotificationData {
  userId: string;
  eventType: EventType;
  context: Record<string, any>;
}

export async function createAiNotification({
  userId,
  eventType,
  context,
}: NotificationData) {
  try {
    // Build prompt for Groq completion based on the event type
    let prompt = "";
    if (eventType === "NEW_AGENT") {
      prompt = `Write an engaging, brief in-app notification title and message (max 2 sentences) for a new AI Agent listed on the marketplace.
Agent Name: "${context.agentName}"
Category: "${context.category}"
Description: "${context.description}"
Format output strictly as JSON with "title" and "message" keys. Example: { "title": "New Agent Alert!", "message": "Explore the newly listed CodeCraft Pro..." }`;
    } else if (eventType === "FEATURE_RELEASE") {
      prompt = `Write a professional notification title and message (max 2 sentences) announcing a new platform feature.
Feature details: "${context.details}"
Format output strictly as JSON with "title" and "message" keys.`;
    } else if (eventType === "REFUND_STATUS") {
      prompt = `Write an informative notification title and message (max 2 sentences) telling a buyer about their refund request status.
Status: "${context.status}"
Order ID: "${context.orderId}"
Format output strictly as JSON with "title" and "message" keys.`;
    } else if (eventType === "CREATOR_VERIFIED") {
      prompt = `Write a congratulatory notification title and message (max 2 sentences) telling a creator that their profile is verified.
Creator Name: "${context.name}"
Format output strictly as JSON with "title" and "message" keys.`;
    } else if (eventType === "MAINTENANCE") {
      prompt = `Write a polite, brief system notification title and message (max 2 sentences) informing the user about scheduled maintenance.
Time: "${context.time}"
Format output strictly as JSON with "title" and "message" keys.`;
    } else {
      prompt = `Write an in-app notification title and message (max 2 sentences) for a platform announcement.
Details: "${context.details}"
Format output strictly as JSON with "title" and "message" keys.`;
    }

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: 256,
      temperature: 0.7,
      response_format: { type: "json_object" },
    });

    const output = completion.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(output);

    const title = parsed.title || "Platform Update";
    const message = parsed.message || "A new marketplace event occurred.";

    // Save notification to database
    const notification = await prisma.notification.create({
      data: {
        userId,
        type: eventType,
        title,
        message,
        status: "UNREAD",
      },
    });

    return notification;
  } catch (err) {
    console.error("Failed to generate AI notification:", err);
    // Fallback to static text insert on error
    const fallbackTitle = eventType.replace("_", " ") + " Update";
    const notification = await prisma.notification.create({
      data: {
        userId,
        type: eventType,
        title: fallbackTitle,
        message: `An update regarding ${eventType.toLowerCase()} has been posted.`,
        status: "UNREAD",
      },
    });
    return notification;
  }
}
