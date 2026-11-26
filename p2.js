let params = new URLSearchParams(window.location.search);

let num = parseInt(params.get("students"));

let container = document.getElementById("players");

for (let i = 0; i < num; i++) {

    let input = document.createElement("input");

    input.type = "text";
    input.name = "player" + (i + 1);
    input.placeholder = "Player " + (i + 1);
    input.required = true;

    container.appendChild(input);
    container.appendChild(document.createElement("br"));
    container.appendChild(document.createElement("br"));
}
let rounds = params.get("rounds");
let pointValue = params.get("pointValue");

let form = document.querySelector("form");

for (let [name, value] of [
    ["rounds", rounds],
    ["pointValue", pointValue]
]) {
    let hidden = document.createElement("input");
    hidden.type = "hidden";
    hidden.name = name;
    hidden.value = value;
    form.appendChild(hidden);
}