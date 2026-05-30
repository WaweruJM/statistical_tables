window.addEventListener(
"scroll",
()=>{

const totalHeight=
document.body.scrollHeight-
window.innerHeight;

const progress=
(window.pageYOffset/
totalHeight)*100;

document.getElementById(
"progressBar"
).style.width=
progress+"%";

});