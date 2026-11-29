import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getFirestore,
    collection,
    addDoc,
    onSnapshot,
    updateDoc,
    doc,
    serverTimestamp,
    increment
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// FIREBASE CONFIGURATION
const firebaseConfig = {
    apiKey: "AIzaSyD-arcLhQGq475C-fxul4J8zmF0oLHgn5w",
    authDomain: "arinna-personal-website.firebaseapp.com",
    projectId: "arinna-personal-website",
    storageBucket: "arinna-personal-website.firebasestorage.app",
    messagingSenderId: "28689531442",
    appId: "1:28689531442:web:48c8c82c4aeac31354b22b"
};

// CONNECT TO FIREBASE
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// COMMENTS SYSTEM
const commentForm = document.getElementById("commentForm");
const commentsList = document.getElementById("commentsList");

// DISPLAY COMMENTS
function displayComments(comments) {

    if (!commentsList) return;

    commentsList.innerHTML = "";

    if (comments.length === 0) {
        commentsList.textContent =
            "No comments yet. Be the first to leave a comment!";

        commentsList.className = "empty-comments";
        return;
    }

    commentsList.className = "";

    comments.forEach(function(comment) {

        const card = document.createElement("div");
        card.className = "comment-card";

        // COMMENT HEADER
        const header = document.createElement("div");
        header.className = "comment-header";

        const name = document.createElement("span");
        name.className = "comment-name";
        name.textContent = comment.name;

        const date = document.createElement("span");
        date.className = "comment-date";

        if (comment.createdAt) {
            date.textContent = comment.createdAt.toDate()
                .toLocaleDateString();
        } else {
            date.textContent = "";
        }

        header.append(name, date);

        // COMMENT MESSAGE
        const message = document.createElement("p");
        message.className = "comment-message";
        message.textContent = comment.message;

        // REACTION BUTTONS
        const actions = document.createElement("div");
        actions.className = "comment-actions";

        ["❤️", "👍", "😂", "😍"].forEach(function(emoji) {

            const button = document.createElement("button");
            button.className = "reaction-btn";
            button.type = "button";

            const count = comment.reactions?.[emoji] || 0;

            button.textContent = emoji + " " + count;

            button.addEventListener("click", async function() {

                button.disabled = true;

                try {

                    await updateDoc(
                        doc(db, "comment", comment.id),
                        {
                            [`reactions.${emoji}`]: increment(1)
                        }
                    );

                } catch (error) {

                    console.error("Reaction error:", error);
                    alert("Unable to update reaction.");

                } finally {

                    button.disabled = false;

                }

            });

            actions.appendChild(button);

        });

        // LIKE BUTTON
        const likeButton = document.createElement("button");
        likeButton.className = "reaction-btn";
        likeButton.type = "button";

        likeButton.textContent =
            "❤️ Like " + (comment.likes || 0);

        likeButton.addEventListener("click", async function() {

            likeButton.disabled = true;

            try {

                await updateDoc(
                    doc(db, "comment", comment.id),
                    {
                        likes: increment(1)
                    }
                );

            } catch (error) {

                console.error("Like error:", error);
                alert("Unable to update like.");

            } finally {

                likeButton.disabled = false;

            }

        });

        actions.appendChild(likeButton);

        // ADD ELEMENTS TO COMMENT CARD
        card.append(header, message, actions);
        commentsList.appendChild(card);

    });

}

// LISTEN FOR COMMENTS FROM FIREBASE
if (commentsList) {

    onSnapshot(
        collection(db, "comment"),

        function(snapshot) {

            const comments = snapshot.docs.map(function(document) {

                return {
                    id: document.id,
                    ...document.data()
                };

            });

            comments.sort(function(a, b) {

                const timeA = a.createdAt?.toMillis() || 0;
                const timeB = b.createdAt?.toMillis() || 0;

                return timeB - timeA;

            });

            displayComments(comments);

        },

        function(error) {

            console.error("Error loading comments:", error);

            commentsList.textContent =
                "Unable to load comments. Please try again.";

        }
    );

}

// SUBMIT A COMMENT
if (commentForm) {

    commentForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("name").value.trim();

        const emailField = document.getElementById("email");
        const email = emailField ? emailField.value.trim() : "";

        const message = document.getElementById("message").value.trim();

        if (!name || !message) {
            return;
        }

        const newComment = {

            name: name,
            email: email,
            message: message,

            likes: 0,

            reactions: {
                "❤️": 0,
                "👍": 0,
                "😂": 0,
                "😍": 0
            },

            createdAt: serverTimestamp()

        };

        try {

            await addDoc(
                collection(db, "comment"),
                newComment
            );

            commentForm.reset();

            const response = document.getElementById("form-response");

            if (response) {
                response.textContent =
                    "Your comment has been posted successfully! 💜";
            }

        } catch (error) {

            console.error("Error submitting comment:", error);

            const response = document.getElementById("form-response");

            if (response) {
                response.textContent =
                    "Unable to post your comment. Please try again.";
            }

        }

    });

}
