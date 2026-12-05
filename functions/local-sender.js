const {initializeApp, cert} = require("firebase-admin/app");
const {getFirestore} = require("firebase-admin/firestore");
const {getMessaging} = require("firebase-admin/messaging");
const serviceAccount = require("./service-account-key.json");

// Initialize Firebase Admin
const app = initializeApp({
  credential: cert(serviceAccount),
});

const db = getFirestore(app);
const messaging = getMessaging(app);

console.log("Firebase Admin initialized");
console.log("Watching notes collection and polling reminders...");

let isInitialSnapshot = true;

db.collection("notes").onSnapshot(
    async (snapshot) => {
    // Skip existing notes on startup
      if (isInitialSnapshot) {
        isInitialSnapshot = false;
        console.log("Initial snapshot loaded, count:", snapshot.docs.length);
        return;
      }

      for (const change of snapshot.docChanges()) {
        if (change.type !== "added") {
          continue;
        }

        const note = change.doc.data();
        if (!note.userId) {
          continue;
        }

        const title = note.title || "New Note Added";
        const body = note.content || note.text || "A new note was created";

        const message = {
          notification: {
            title: "New Note Added",
            body: `${title}: ${body}`.substring(0, 200),
          },
          data: {
            type: "new_note",
            noteId: change.doc.id,
          },
          topic: `user_${note.userId}`,
        };

        try {
          const response = await messaging.send(message);
          console.log("New note notification sent:", response);
        } catch (error) {
          console.error("Error sending new note notification:", error);
        }
      }
    },
    (error) => {
      console.error("Firestore listener error:", error);
    },
);

const checkDueReminders = async () => {
  try {
    const nowMillis = Date.now();
    const dueSnapshot = await db
        .collection("notes")
        .where("reminderSent", "==", false)
        .get();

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
      console.log("Reminder sent for note:", docSnap.id);
    }
  } catch (error) {
    console.error("Error checking due reminders:", error);
  }
};

// Poll every 15 seconds for local testing/demo
setInterval(checkDueReminders, 15000);
