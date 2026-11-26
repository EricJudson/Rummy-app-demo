
const params = new URLSearchParams(window.location.search);

// ==========================================
// 1. READ GAME SETTINGS
// ==========================================

const numRounds = parseInt(params.get("rounds"), 10);
const pointValue = parseFloat(params.get("pointValue")) || 1;

// Detect player names from URL
const playerKeys = [...params.keys()]
    .filter(key => /^player\d+$/.test(key))
    .sort((a, b) =>
        parseInt(a.replace("player", ""), 10) -
        parseInt(b.replace("player", ""), 10)
    );

const players = playerKeys.map(key => params.get(key));
const numPlayers = players.length;


// ==========================================
// 2. VALIDATE SETTINGS
// ==========================================

if (
    numPlayers < 1 ||
    !Number.isInteger(numRounds) ||
    numRounds < 1 ||
    !Number.isFinite(pointValue) ||
    pointValue <= 0
) {
    document.body.innerHTML = `
        <h2>Invalid game settings</h2>
        <p>Please check player names, rounds and point value.</p>
        <button onclick="history.back()">Go Back</button>
    `;

    throw new Error("Invalid game settings");
}


// ==========================================
// 3. GET HTML ELEMENTS
// ==========================================

const table = document.getElementById("scoreTable");

const thead = table.querySelector("thead");
const tbody = table.querySelector("tbody");
const tfoot = table.querySelector("tfoot");

const finalSettlement =
    document.getElementById("finalSettlement");


// Store settled rounds
const roundResults = Array(numRounds).fill(null);


// Currency formatter
const currency = amount =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);

    // Display game info
document.getElementById("gameInfo").textContent =   
    `${numPlayers} Players | ${numRounds} Rounds | ` +
    `${currency(pointValue)} per point`;

// Create Table Header
const headerRow = document.createElement("tr"); 

const roundHeader = document.createElement("th");
roundHeader.textContent = "Round";

headerRow.appendChild(roundHeader);


// Player name columns
players.forEach(name => {

    const th = document.createElement("th");
    th.textContent = name;

    headerRow.appendChild(th);
});


// Settlement column
const resultHeader = document.createElement("th");
resultHeader.textContent = "Round Settlement";

headerRow.appendChild(resultHeader);

thead.appendChild(headerRow);


// ==========================================
// 6. CREATE SCORE INPUT ROWS
// ==========================================

for (let round = 0; round < numRounds; round++) {

    const row = document.createElement("tr");


    // Round number
    const roundCell = document.createElement("td");
    roundCell.textContent = round + 1;

    row.appendChild(roundCell);


    // Player score inputs
    for (let player = 0; player < numPlayers; player++) {

        const cell = document.createElement("td");

        const input = document.createElement("input");

        input.type = "number";
        input.min = "0";
        input.step = "1";
        // input.value = "0";
        input.className = "score";

        input.dataset.round = round;
        input.dataset.player = player;


        // When score changes
        input.addEventListener("input", () => {

            // Reset previous settlement
            roundResults[round] = null;

            // Clear only result text
            // DO NOT remove the Settle button
            const resultText =
                document.getElementById("resultText" + round);

            if (resultText) {
                resultText.innerHTML = "";
            }

            // Clear final settlement
            finalSettlement.innerHTML = "";

            // Update total points
            updateTotals();
        });


        cell.appendChild(input);
        row.appendChild(cell);
    }


    // ======================================
    // ROUND SETTLEMENT CELL
    // ======================================

    const resultCell = document.createElement("td");

    resultCell.className = "result";


    // Separate result container
    const resultText = document.createElement("div");

    resultText.id = "resultText" + round;

    resultCell.appendChild(resultText);


    // Settle button
    const settleButton = document.createElement("button");

    settleButton.textContent = "Settle";
    settleButton.className = "settle-round";

    settleButton.addEventListener("click", () => {
        settleRound(round);
    });


    // Button is added separately from result text
    resultCell.appendChild(settleButton);

    row.appendChild(resultCell);

    tbody.appendChild(row);
}


// ==========================================
// 7. CREATE TOTAL POINTS ROW
// ==========================================

const totalRow = document.createElement("tr");

const totalLabel = document.createElement("td");
totalLabel.textContent = "Total points";

totalRow.appendChild(totalLabel);


for (let player = 0; player < numPlayers; player++) {

    const cell = document.createElement("td");

    cell.id = "total" + player;
    cell.textContent = "0";

    totalRow.appendChild(cell);
}


const emptyCell = document.createElement("td");

totalRow.appendChild(emptyCell);

tfoot.appendChild(totalRow);


// ==========================================
// 8. GET ROUND SCORES
// ==========================================

function getRoundScores(round) {

    const scores = [];

    for (let player = 0; player < numPlayers; player++) {

        const input = document.querySelector(
            `.score[data-round="${round}"][data-player="${player}"]`
        );

        if (
            input.value === "" ||
            !Number.isFinite(Number(input.value)) ||
            Number(input.value) < 0
        ) {
            alert(`Enter valid scores for Round ${round + 1}`);
            return null;
        }

        scores.push(Number(input.value));
    }

    return scores;
}


// ==========================================
// 9. UPDATE TOTAL POINTS
// ==========================================

function updateTotals() {

    for (let player = 0; player < numPlayers; player++) {

        let total = 0;

        document.querySelectorAll(
            `.score[data-player="${player}"]`
        ).forEach(input => {

            total += Number(input.value) || 0;
        });

        document.getElementById("total" + player).textContent =
            total;
    }
}


// ==========================================
// 10. SETTLE INDIVIDUAL ROUND
// ==========================================

function settleRound(round) {

    const scores = getRoundScores(round);

    if (scores === null) {
        return;
    }


    // Find lowest score
    const lowestScore = Math.min(...scores);


    // Find winner(s)
    const winners = [];

    scores.forEach((score, player) => {

        if (score === lowestScore) {
            winners.push(player);
        }
    });


    // Calculate pot from losing players
    let totalPot = 0;

    scores.forEach((score, player) => {

        if (!winners.includes(player)) {
            totalPot += score * pointValue;
        }
    });


    // Split pot among winners
    const payoutEach = totalPot / winners.length;


    // Net amount for each player
    const netAmounts = Array(numPlayers).fill(0);


    // Add winnings
    winners.forEach(player => {

        netAmounts[player] += payoutEach;
    });


    // Deduct losing players' payments
    scores.forEach((score, player) => {

        if (!winners.includes(player)) {

            netAmounts[player] -= score * pointValue;
        }
    });


    // Save result
    roundResults[round] = {
        winners,
        payoutEach,
        netAmounts
    };


    // ======================================
    // DISPLAY ROUND RESULT
    // ======================================

    const resultText =
        document.getElementById("resultText" + round);

    resultText.innerHTML = "";


    // Winner name
    const winnerText = document.createElement("div");

    winnerText.className = "winner";

    winnerText.textContent =
        winners.map(player => players[player]).join(", ");

    resultText.appendChild(winnerText);


    // Winner payout
    const payoutText = document.createElement("div");

    payoutText.textContent =
        "Gets " + currency(payoutEach);

    resultText.appendChild(payoutText);


    // Clear previous final settlement
    finalSettlement.innerHTML = "";
}


// ==========================================
// 11. FINAL SETTLEMENT
// ==========================================

function settleFinal() {

    // Check every round has been settled
    for (let round = 0; round < numRounds; round++) {

        if (roundResults[round] === null) {

            alert(`Please settle Round ${round + 1} first.`);
            return;
        }
    }


    // Calculate final balances
    const balances = Array(numPlayers).fill(0);

    roundResults.forEach(result => {

        result.netAmounts.forEach((amount, player) => {

            balances[player] += amount;
        });
    });


    // Find highest balance
    const highestBalance = Math.max(...balances);


    // Find overall winner(s)
    const overallWinners = [];

    balances.forEach((balance, player) => {

        if (Math.abs(balance - highestBalance) < 0.001) {

            overallWinners.push(player);
        }
    });


    // Display final settlement
    finalSettlement.innerHTML = "";


    // Heading
    const heading = document.createElement("h3");

    heading.textContent = "Final Settlement";

    finalSettlement.appendChild(heading);


    // Overall winner
    const winnerText = document.createElement("p");

    winnerText.className = "winner";

    winnerText.textContent =
        "Overall Winner: " +
        overallWinners.map(player => players[player]).join(", ");

    finalSettlement.appendChild(winnerText);


    // Net winnings
    const amountText = document.createElement("p");

    amountText.textContent =
        "Net winnings: " + currency(highestBalance);

    finalSettlement.appendChild(amountText);


    // Player balances heading
    const settlementHeading = document.createElement("h4");

    settlementHeading.textContent = "Player Balances";

    finalSettlement.appendChild(settlementHeading);


    // Display player balances
    players.forEach((name, player) => {

        const p = document.createElement("p");

        const balance = balances[player];

        if (balance > 0) {

            p.textContent =
                `${name} receives ${currency(balance)}`;

        } else if (balance < 0) {

            p.textContent =
                `${name} pays ${currency(Math.abs(balance))}`;

        } else {

            p.textContent =
                `${name}: Settled (₹0)`;
        }

        finalSettlement.appendChild(p);
    });
}


// ==========================================
// 12. FINAL SETTLEMENT BUTTON
// ==========================================

document.getElementById("finalButton").addEventListener(
    "click",
    settleFinal
);


// ==========================================
// 13. INITIALIZE SCOREBOARD
// ==========================================

updateTotals();
