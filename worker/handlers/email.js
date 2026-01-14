

export const sendEmail = async (event) => {
    console.log(`📡 [EMAIL] Attempting to send to: ${event.data.email || "unknown"}`);

    // Simulate a 10% chance of failure to test our future retry logic
    if (Math.random() < 0.1) {
        throw new Error("📡 [EMAIL] Failed to send email");
    }

    console.log(`📡 [EMAIL] Successfully sent to: ${event.data.email}`);
    return true;
}