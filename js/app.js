/* DARK MODE */

const themeButton =
document.getElementById(
"themeToggle"
);

themeButton.addEventListener(
"click",
()=>{

document.body.classList.toggle(
"dark"
);

});