
/* =========================================
   RPS ARENA
   Computer Mode + Online Multiplayer
========================================= */

import {
    auth,
    db
} from "./firebase.js";

import {
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
    ref,
    set,
    get,
    update,
    onValue,
    remove
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";


/* =========================================
   GLOBAL VARIABLES
========================================= */

let currentMode = "";
let playerName = "Player";
let roomId = "";
let playerId = "";
let playerNumber = 0;

let playerScore = 0;
let opponentScore = 0;

let myMove = "";
let opponentMove = "";

let currentRoom = null;
let unsubscribeRoom = null;

let roundFinished = false;


/* =========================================
   GAME CONFIGURATION
========================================= */

const moves = {
    rock: "✊",
    paper: "✋",
    scissors: "✌️"
};


/* =========================================
   FIREBASE AUTHENTICATION
========================================= */

let authReady = false;

async function initializeFirebase() {
    try {
        const result = await signInAnonymously(auth);

        playerId = result.user.uid;
        authReady = true;

        console.log("Firebase connected:", playerId);

    } catch (error) {
        console.error("Firebase Error:", error);

        authReady = false;
    }
}

initializeFirebase();


/* =========================================
   SCREEN MANAGEMENT
========================================= */

function showScreen(screenId) {

    document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.add("hidden");
    });

    document.getElementById(screenId).classList.remove("hidden");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


function goHome() {

    if (unsubscribeRoom) {
        unsubscribeRoom();
        unsubscribeRoom = null;
    }

    currentMode = "";
    roomId = "";
    currentRoom = null;

    showScreen("home");
}


/* =========================================
   MODE SELECTION
========================================= */

function showMode(mode) {

    currentMode = mode;

    if (mode === "computer") {

        startComputerGame();

    } else if (mode === "online") {

        showScreen("online");

    }
}


/* =========================================
   COMPUTER MODE
========================================= */

function startComputerGame() {

    playerScore = 0;
    opponentScore = 0;

    playerName = "YOU";

    document.getElementById("player1").textContent = "YOU";
    document.getElementById("player2").textContent = "COMPUTER";

    updateScore();

    resetRound();

    showScreen("game");
}


/* =========================================
   PLAY COMPUTER GAME
========================================= */

function play(move) {

    if (roundFinished) return;

    if (currentMode === "computer") {

        playComputer(move);

    } else if (currentMode === "online") {

        playOnline(move);

    }

}


function playComputer(move) {

    myMove = move;

    const computerMoves = [
        "rock",
        "paper",
        "scissors"
    ];

    opponentMove = computerMoves[
        Math.floor(Math.random() * computerMoves.length)
    ];

    displayMoves();

    const result = calculateWinner(myMove, opponentMove);

    showResult(result);

}


/* =========================================
   WINNER CALCULATION
========================================= */

function calculateWinner(player, opponent) {

    if (player === opponent) {
        return "draw";
    }

    if (
        (player === "rock" && opponent === "scissors") ||
        (player === "paper" && opponent === "rock") ||
        (player === "scissors" && opponent === "paper")
    ) {
        return "win";
    }

    return "lose";

}


/* =========================================
   RESULT DISPLAY
========================================= */

function showResult(result) {

    const resultElement = document.getElementById("result");

    roundFinished = true;

    if (result === "win") {

        resultElement.textContent = "🎉 YOU WIN!";

        playerScore++;

    } else if (result === "lose") {

        resultElement.textContent = "😔 YOU LOSE!";

        opponentScore++;

    } else {

        resultElement.textContent = "🤝 IT'S A DRAW!";

    }

    updateScore();

    document.getElementById("nextRound").classList.remove("hidden");

}


function displayMoves() {

    document.getElementById("yourMove").textContent =
        moves[myMove];

    document.getElementById("opponentMove").textContent =
        moves[opponentMove];

}


/* =========================================
   SCORE UPDATE
========================================= */

function updateScore() {

    document.getElementById("score1").textContent =
        playerScore;

    document.getElementById("score2").textContent =
        opponentScore;

}


/* =========================================
   RESET ROUND
========================================= */

function resetRound() {

    myMove = "";
    opponentMove = "";

    roundFinished = false;

    document.getElementById("yourMove").textContent = "?";

    document.getElementById("opponentMove").textContent = "?";

    document.getElementById("result").textContent =
        "CHOOSE YOUR WEAPON";

    document.getElementById("nextRound").classList.add("hidden");

}


/* =========================================
   NEXT ROUND
========================================= */

document.getElementById("nextRound").addEventListener(
    "click",
    () => {

        if (currentMode === "computer") {

            resetRound();

        } else if (currentMode === "online") {

            resetRound();

        }

    }
);


/* =========================================
   ONLINE MULTIPLAYER
========================================= */

async function createRoom() {

    if (!authReady) {
        showRoomMessage("Connecting to server. Please wait...");
        return;
    }

    playerName = getPlayerName();

    if (!playerName) return;

    roomId = Math.floor(
        100000 + Math.random() * 900000
    ).toString();

    const roomRef = ref(db, "rooms/" + roomId);

    try {

        const roomData = {
            status: "waiting",
            host: {
                uid: playerId,
                name: playerName,
                score: 0,
                move: ""
            },
            guest: null,
            createdAt: Date.now()
        };

        await set(roomRef, roomData);

        playerNumber = 1;
        currentMode = "online";

        document.getElementById("roomMessage").textContent =
            "Room created! Code: " + roomId +
            " — Share this code with your friend.";

        listenToRoom();

    } catch (error) {

        console.error(error);

        showRoomMessage("Could not create room. Try again.");

    }

}


/* =========================================
   JOIN ROOM
========================================= */

async function joinRoom() {

    if (!authReady) {
        showRoomMessage("Connecting to server. Please wait...");
        return;
    }

    playerName = getPlayerName();

    if (!playerName) return;

    roomId = document.getElementById("roomCode")
        .value.trim();

    if (!/^\d{6}$/.test(roomId)) {

        showRoomMessage("Enter a valid 6-digit room code.");

        return;
    }

    const roomRef = ref(db, "rooms/" + roomId);

    try {

        const snapshot = await get(roomRef);

        if (!snapshot.exists()) {

            showRoomMessage("Room not found.");

            return;
        }

        const room = snapshot.val();

        if (room.status !== "waiting" || room.guest) {

            showRoomMessage("Room is already full.");

            return;
        }

        await update(roomRef, {

            guest: {
                uid: playerId,
                name: playerName,
                score: 0,
                move: ""
            },

            status: "playing"

        });

        playerNumber = 2;
        currentMode = "online";

        listenToRoom();

    } catch (error) {

        console.error(error);

        showRoomMessage("Could not join room.");

    }

}


/* =========================================
   PLAYER NAME
========================================= */

function getPlayerName() {

    const input = document.getElementById("playerName");

    const name = input.value.trim();

    if (!name) {

        showRoomMessage("Please enter your player name.");

        input.focus();

        return "";

    }

    return name;

}


function showRoomMessage(message) {

    document.getElementById("roomMessage").textContent =
        message;

}


/* =========================================
   LISTEN TO ROOM
========================================= */

function listenToRoom() {

    const roomRef = ref(db, "rooms/" + roomId);

    if (unsubscribeRoom) {
        unsubscribeRoom();
    }

    unsubscribeRoom = onValue(roomRef, snapshot => {

        if (!snapshot.exists()) {

            showRoomMessage("Room no longer exists.");

            goHome();

            return;
        }

        currentRoom = snapshot.val();

        if (!currentRoom.guest) {

            showRoomMessage(
                "Waiting for your friend... Room Code: " + roomId
            );

            return;
        }

        startOnlineGame();

        updateOnlineInterface();

    });

}


/* =========================================
   START ONLINE GAME
========================================= */

function startOnlineGame() {

    const room = currentRoom;

    if (!room || !room.guest) return;

    const opponent = playerNumber === 1
        ? room.guest
        : room.host;

    document.getElementById("player1").textContent =
        playerName;

    document.getElementById("player2").textContent =
        opponent.name;

    playerScore = 0;
    opponentScore = 0;

    updateScore();

    resetRound();

    showScreen("game");

}


/* =========================================
   ONLINE INTERFACE
========================================= */

function updateOnlineInterface() {

    if (!currentRoom) return;

    const mine = playerNumber === 1
        ? currentRoom.host
        : currentRoom.guest;

    const theirs = playerNumber === 1
        ? currentRoom.guest
        : currentRoom.host;

    if (!mine || !theirs) return;

    playerScore = mine.score || 0;
    opponentScore = theirs.score || 0;

    updateScore();

    if (mine.move && theirs.move) {

        if (!roundFinished) {

            myMove = mine.move;
            opponentMove = theirs.move;

            displayMoves();

            const result = calculateWinner(myMove, opponentMove);

            roundFinished = true;

            document.getElementById("result").textContent =
                result === "win" ? "🎉 YOU WIN!" :
                result === "lose" ? "😔 YOU LOSE!" :
                "🤝 IT'S A DRAW!";

            document.getElementById("nextRound").classList.remove("hidden");

        }

    } else if (mine.move) {

        document.getElementById("result").textContent =
            "WAITING FOR OPPONENT...";

    } else {

        document.getElementById("result").textContent =
            "MAKE YOUR MOVE";

    }

}


/* =========================================
   ONLINE MOVE
========================================= */

async function playOnline(move) {

    if (roundFinished || !currentRoom) return;

    const roomRef = ref(db, "rooms/" + roomId);

    const playerPath = playerNumber === 1
        ? "host"
        : "guest";

    try {

        await update(
            ref(db, "rooms/" + roomId + "/" + playerPath),
            {
                move: move
            }
        );

    } catch (error) {

        console.error(error);

        showRoomMessage("Move could not be submitted.");

    }

}


/* =========================================
   GLOBAL FUNCTIONS
========================================= */

window.goHome = goHome;
window.showMode = showMode;
window.play = play;
window.createRoom = createRoom;
window.joinRoom = joinRoom;
