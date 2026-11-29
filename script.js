
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getFirestore,
    collection,
    addDoc,
    onSnapshot,
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    getAuth,
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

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
const auth = getAuth(app);

// COMMENTS SYSTEM
const commentForm = document.getElementById("commentForm");
const commentsList = document.getElementById("commentsList");

const reactions = {
    "❤️": "heart",
    "👍": "thumbsUp",
    "😂": "laugh",
    "😍": "heartEyes"
};

let currentUser = null;
let comments = [];
const commentListeners = new Map();

// FORMAT DATE
function formatDate(comment) {
    if (comment.createdAt?.toDate) {
        return comment.createdAt.toDate().toLocaleDateString();
    }
    return "";
}

// DISPLAY COMMENTS
function displayComments() {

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

        const header = document.createElement("div");
        header.className = "comment-header";

        const name = document.createElement("span");
        name.className = "comment-name";
        name.textContent = comment.name;

        const date = document.createElement("span");
        date.className = "comment-date";
        date.textContent = formatDate(comment);

        header.append(name, date);

        const message = document.createElement("p");
        message.className = "comment-message";
        message.textContent = comment.message;

        const actions = document.createElement("div");
        actions.className = "comment-actions";

        // LIKE BUTTON
        const likeButton = document.createElement("button");
        likeButton.className = "reaction-btn";
        likeButton.type = "button";
        likeButton.textContent = "❤️ Like 0";
        likeButton.disabled = true;

        likeButton.addEventListener("click", async function() {

            if (!currentUser || likeButton.disabled) return;

            likeButton.disabled = true;

            try {
                await setDoc(
                    doc(db, "comment", comment.id, "likes", currentUser.uid),
                    {
                        createdAt: serverTimestamp()
                    }
                );
            } catch (error) {
                console.error("Like error:", error);
                alert("You have already liked this comment or an error occurred.");
            }

        });

        actions.appendChild(likeButton);

        // EMOJI REACTIONS
        Object.entries(reactions).forEach(function([emoji, reactionType]) {

            const button = document.createElement("button");
            button.className = "reaction-btn";
            button.type = "button";
            button.textContent = emoji + " 0";
            button.disabled = true;

            button.addEventListener("click", async function() {

                if (!currentUser || button.disabled) return;

                button.disabled = true;

                try {
                    await setDoc(
                        doc(
                            db,
                            "comment",
                            comment.id,
                            "reactions",
                            reactionType,
                            "users",
                            currentUser.uid
                        ),
                        {
                            createdAt: serverTimestamp()
                        }
                    );
                } catch (error) {
                    console.error("Reaction error:", error);
                    alert("You have already reacted or an error occurred.");
                }

            });

            actions.appendChild(button);

            // LISTEN TO REACTION COUNTS
            const reactionPath =
                "comment/" + comment.id +
                "/reactions/" + reactionType + "/users";

            const reactionListener = onSnapshot(
                collection(db, reactionPath),
                function(snapshot) {

                    const alreadyReacted = snapshot.docs.some(
                        item => item.id === currentUser?.uid
                    );

                    button.textContent = emoji + " " + snapshot.size;
                    button.disabled = alreadyReacted || !currentUser;

                }
            );

            if (!commentListeners.has(comment.id)) {
                commentListeners.set(comment.id, []);
            }

            commentListeners.get(comment.id).push(reactionListener);

        });

        // LISTEN TO LIKE COUNT
        const likeListener = onSnapshot(
            collection(db, "comment", comment.id, "likes"),
            function(snapshot) {

                const alreadyLiked = snapshot.docs.some(
                    item => item.id === currentUser?.uid
                );

                likeButton.textContent =
                    (alreadyLiked ? "❤️ Liked " : "🤍 Like ") +
                    snapshot.size;

                likeButton.disabled = alreadyLiked || !currentUser;

            }
        );

        if (!commentListeners.has(comment.id)) {
            commentListeners.set(comment.id, []);
        }

        commentListeners.get(comment.id).push(likeListener);

        card.append(header, message, actions);
        commentsList.appendChild(card);

    });

}

// LOAD COMMENTS
function loadComments() {

    onSnapshot(collection(db, "comment"), function(snapshot) {

        // Stop old reaction listeners before rebuilding cards
        commentListeners.forEach(function(listeners) {
            listeners.forEach(unsubscribe => unsubscribe());
        });

        commentListeners.clear();

        comments = snapshot.docs.map(function(item) {
            return {
                id: item.id,
                ...item.data()
            };
        });

        comments.sort(function(a, b) {
            const timeA = a.createdAt?.toMillis() || 0;
            const timeB = b.createdAt?.toMillis() || 0;
            return timeB - timeA;
        });

        displayComments();

    }, function(error) {
        console.error("Loading comments error:", error);
        commentsList.textContent = "Unable to load comments.";
    });

}

// SUBMIT A COMMENT
if (commentForm) {

    commentForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const message = document.getElementById("message").value.trim();

        if (!name || !email || !message) return;

        const submitButton = commentForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) submitButton.disabled = true;

        try {

            await addDoc(collection(db, "comment"), {
                name: name,
                email: email,
                message: message,
                createdAt: serverTimestamp()
            });

            commentForm.reset();

            document.getElementById("form-response").textContent =
                "Your comment has been posted successfully! 💜";

        } catch (error) {

            console.error("Comment submission error:", error);

            document.getElementById("form-response").textContent =
                "Unable to post your comment. Please try again.";

        } finally {
            if (submitButton) submitButton.disabled = false;
        }

    });

}

// START FIREBASE AUTHENTICATION
signInAnonymously(auth)
    .then(function(result) {

        currentUser = result.user;

        console.log("Visitor authenticated:", currentUser.uid);

        loadComments();

    })
    .catch(function(error) {

        console.error("Authentication error:", error);

        if (commentsList) {
            commentsList.textContent =
                "Unable to connect. Please refresh the page.";
        }

    });
