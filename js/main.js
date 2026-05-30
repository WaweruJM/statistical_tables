document.addEventListener("DOMContentLoaded", () => {

console.log(
"Statistical Tables Handbook Loaded"
);

const cards =
document.querySelectorAll(".card");

cards.forEach(card => {

card.addEventListener("click", () => {

card.classList.toggle("active");

});

});

});