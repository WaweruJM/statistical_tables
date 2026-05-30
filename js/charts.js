const ctx =
document.getElementById(
"normalChart"
);

new Chart(ctx,{

type:"line",

data:{

labels:[
-3,-2,-1,0,1,2,3
],

datasets:[{

label:
"Normal Distribution",

data:[
0.01,
0.05,
0.24,
0.40,
0.24,
0.05,
0.01
]

}]

}

});