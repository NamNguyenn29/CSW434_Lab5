const {setGlobalOptions} = require("firebase-functions");
const {onDocumentCreated} = require("firebase-functions/v2/firestore");
const {onSchedule} = require("firebase-functions/v2/scheduler");
const logger = require("firebase-functions/logger");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore} = require("firebase-admin/firestore");
const {getMessaging} = require("firebase-admin/messaging");

initializeApp();
setGlobalOptions({maxInstances: 10});

const db = getFirestore();
const messaging = getMessaging();

/**
 * Send a push notification to the note owner when a new note is created.
 */
exports.onNoteCreated = onDocumentCreated("notes/{noteId}", async (event) => {
  const snapshot = event.data;
  if (!snapshot) {
    return;
  }

  const note = snapshot.data();
  if (!note || !note.userId) {
    logger.warn("Note missing userId, skipping notification", {
      noteId: event.params.noteId,
    });
    return;
  }

  const title = note.title || "New Note Added";
  const body = note.content || note.text || "A new note was created";

  await messaging.send({
    notification: {
      title: "New Note Added",
      body: `${title}: ${body}`.substring(0, 200),
    },
    data: {
      type: "new_note",
      noteId: event.params.noteId,
    },
    topic: `user_${note.userId}`,
  });

  logger.info("Sent new note notification", {
    noteId: event.params.noteId,
    userId: note.userId,
  });
});

/**
 * Periodically check for due reminders and send FCM notifications.
 */
exports.checkDueReminders = onSchedule("every 1 minutes", async () => {
  const nowMillis = Date.now();
  const dueSnapshot = await db
      .collection("notes")
      .where("reminderSent", "==", false)
      .get();

  if (dueSnapshot.empty) {
    return;
  }

  for (const docSnap of dueSnapshot.docs) {
    const note = docSnap.data();
    if (
      !note.userId ||
      !note.reminderTime ||
      note.reminderTime.toMillis() > nowMillis
    ) {
      continue;
    }

    const title = note.title || "Note Reminder";
    const body = note.content || note.text || "You have a scheduled reminder";

    try {
      await messaging.send({
        notification: {
          title: `Reminder: ${title}`,
          body: body.substring(0, 200),
        },
        data: {
          type: "reminder",
          noteId: docSnap.id,
        },
        topic: `user_${note.userId}`,
      });

      await docSnap.ref.update({reminderSent: true});
      logger.info("Sent reminder notification", {
        noteId: docSnap.id,
        userId: note.userId,
      });
    } catch (error) {
      logger.error("Failed to send reminder", {
        noteId: docSnap.id,
        error: error.message,
      });
    }
  }
});
