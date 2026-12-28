/* ===== made-up problems, so that the bank can be seen full. Only for the design; the app's own bank starts empty =====
   entry of a curriculum: how many, difficulty 1 to 3, and the names, each made from a running number */
const MADE=(()=>{return{
"Competition math":{
 "What makes a prime":[500,2,k=>`Is ${6*k+91} a prime?`,k=>`The first prime after ${10*k+100}`,k=>`${2*k+60} as a product of primes`,k=>`Two primes that add up to ${2*k+30}`],
 "How many divisors?":[200,2,k=>`How many divisors does ${12*k+24} have?`,k=>`All divisors of ${6*k+42}`],
 "The biggest one in common":[180,2,k=>`The biggest number that divides ${12*k+36} and ${18*k+24}`,k=>`Square tiles for a floor of ${6*k+42} by ${10*k+50}`],
 "The last digit":[120,3,k=>`The last digit of 7 to the power of ${k+13}`,k=>`The last digit of 3 to the power of ${2*k+21}`],
 "One choice after another":[160,1,k=>`${k+3} shirts and ${k+4} pairs of trousers`,k=>`${k+3} roads there, ${k+2} roads back`],
 "When order doesn't matter":[140,2,k=>`Two out of ${k+6} for a team`,k=>`Handshakes among ${k+5} people`],
 "Counting the rest instead":[90,3,k=>`At least one six in ${k+2} throws`,k=>`Numbers up to ${50*k+100} without a 7`],
 "Sums of a row":[219,2,k=>`The sum from 1 to ${5*k+20}`,k=>`The first ${k+8} even numbers, added up`,k=>`Every third number up to ${3*k+30}`],
 "What comes back again":[110,3,k=>`Digit number ${k+20} of one seventh`,k=>`Which weekday is it in ${10*k+100} days?`],
 "Finding the hidden pair":[129,2,k=>`The shadow of a tree ${k+4} m tall`,k=>`Two triangles, sides ${k+3} cm and ${2*k+6} cm`],
 "Areas and their ratio":[99,2,k=>`Sides ${k+2} times as long, and the area?`,k=>`A map at 1 to ${500*k+500}`],
 "Lines in a trapezoid":[80,2,k=>`A trapezoid with sides ${k+4} cm and ${2*k+9} cm`,k=>`Its middle line is ${k+5} cm long`],
 "Over the same arc":[149,2,k=>`An angle over an arc of ${2*k+30} degrees`,k=>`Two angles, one of them ${k+15} degrees`],
 "Two lines from one point":[70,3,k=>`From a point ${k+5} cm outside the circle`,k=>`Two chords that cross at ${k+40} degrees`],
 "Four points on a circle":[90,3,k=>`Four points, one angle of ${k+55} degrees`],
 "Touching lines":[100,2,k=>`Touching a circle of radius ${k+3} cm`,k=>`One rope around circles of ${k+3} cm and ${2*k+5} cm`]},
"Five weeks of fractions":{
 "Halves, quarters and more":[24,1,k=>`Color one part out of ${k+2}`],"The same in other words":[30,1,k=>`2/3 with ${3*k+6} at the bottom`],"Which one is bigger?":[26,1,k=>`${k+2}/${k+3} or ${k+3}/${k+4}?`],
 "The same bottom number":[22,1,k=>`2/${k+5} and 3/${k+5}`],"A common bottom number":[28,2,k=>`One bottom number for 1/${k+3} and 1/${k+5}`],"Different bottom numbers":[35,2,k=>`1/${k+2} plus 1/${k+3}`],"Mixed numbers":[20,2,k=>`${k+1} and a half plus 2 and a third`],
 "A fraction of a number":[40,1,k=>`Three quarters of ${4*k+20}`],"Fraction times fraction":[25,2,k=>`2/3 times 1/${k+4}`],"Making it simpler first":[18,2,k=>`${k+4}/9 times 3/${k+4}`],
 "How often does it fit?":[20,2,k=>`How many quarters are in ${k+3}?`],"Turning it over":[24,2,k=>`${k+2} divided by 2/3`],"Mixed numbers again":[16,3,k=>`${k+2} and a half divided by 5/4`],
 "Stories with fractions":[30,2,k=>`A cake for ${k+3} children`],"A small test":[5,2,k=>`Small test, question ${k+1}`]},
"Armenian school":{
 "1 Sorting into groups":[14,1,k=>`Sort these ${k+5} buttons`],"1 Adding to 10":[36,1,k=>`Up to 10, exercise ${k+1}`],"1 First problems":[30,1,k=>`${k+3} birds, and 2 fly away`],"1 Adding across ten":[40,1,k=>`8 plus something is ${k+11}`],
 "2 Adding in columns":[60,1,k=>`${k+27} plus 38, in columns`],"2 Table of 7, 8 and 9":[45,1,k=>`Which times table has ${7*k+14}?`],"2 Hours and minutes":[24,1,k=>`The bus leaves in ${k+12} minutes`],"2 Bar charts":[12,1,k=>`A chart of ${k+4} pets`],"2 Numbers to 1,000":[30,1,k=>`${11*k+305} in hundreds, tens and ones`],
 "3 Roman numerals":[25,1,k=>`${k+14} in Roman numerals`],"3 Remainders":[50,1,k=>`${3*k+17} divided by 5, and what is left?`],"3 Order of operations":[48,2,k=>`${k+2} + 3 × 4 − 5`],"3 Puzzles":[20,2,k=>`Puzzle with ${k+3} matches`],
 "4 Dividing by two and three digits":[80,2,k=>`${24*k+288} divided by 24`],"4 A part of a number":[35,1,k=>`Two fifths of ${5*k+25}`],"4 Distance, time, speed":[60,2,k=>`${k+3} hours at ${5*k+40} km an hour`],
 "5 Laws of adding and multiplying":[30,1,k=>`25 × ${k+7} × 4, the short way`],"5 Volume of a box":[40,2,k=>`A box of 3 by 4 by ${k+5} cm`],"5 Prime numbers":[70,2,k=>`Prime or not: ${2*k+31}`],"5 Greatest common divisor":[65,2,k=>`What divides both ${8*k+24} and ${12*k+20}?`],"5 Adding and subtracting fractions":[90,2,k=>`3/4 minus 1/${k+2}`],"5 Average":[32,1,k=>`The average of 6, 9 and ${3*k+12}`],
 "6 Percent":[110,2,k=>`${k+5}% of 200`],"6 Probability":[45,2,k=>`One red ball among ${k+4}`],"6 Adding and subtracting negatives":[75,1,k=>`−${k+4} + 9`],"6 Equations":[120,2,k=>`2x + ${k+3} = 25`],"6 Multiplying decimals":[55,2,k=>`0.${k+12} times 1.5`],
 "7 Linear equations":[200,1,k=>`3x − ${k+4} = x + 6`],"7 Square formulas":[85,2,k=>`(x + ${k+2}) times itself`],"7 Parallel lines":[39,2,k=>`A crossing line at ${k+31} degrees`],"7 Angles of a triangle":[70,1,k=>`Two angles are ${k+25} and 60 degrees`],
 "8 Two equations, two unknowns":[84,2,k=>`x + y = ${k+8} and x − y = 2`],"8 Quadratic equations":[500,2,k=>`x times (x + ${k+2}) = ${3*(k+5)}`],"8 Square roots":[90,1,k=>`Between which numbers is the root of ${k+11}?`],"8 Pythagoras":[198,2,k=>`Legs of ${k+4} cm and ${k+7} cm`],"8 Areas":[58,1,k=>`A parallelogram, ${k+5} cm by 6 cm`],"8 Trapezium":[41,2,k=>`A trapezium with a height of ${k+3} cm`],"8 Thales' theorem":[33,2,k=>`Parallel cuts, ${k+2} cm and 9 cm`],
 "9 Quadratic function":[95,2,k=>`The lowest point when c is ${k+1}`],"9 Arithmetic progression":[80,2,k=>`Start at 5, add ${k+3} each time`],"9 Cosine theorem":[60,3,k=>`Sides 7 and ${k+8}, 60 degrees between them`],
 "10 First trigonometry":[88,2,k=>`The sine of ${k+1} degrees, first drawn, then measured`],"10 Trigonometric equations":[76,3,k=>`Where is the sine ${k+1} hundredths?`],
 "11 Logarithms":[92,2,k=>`The logarithm of ${k+2} to the base 2`],"11 The derivative":[104,3,k=>`How steep is the curve at x = ${k+1}?`],
 "12 Proof":[24,3,k=>`Prove it for every number above ${k+3}`],"12 Definite integral":[86,3,k=>`The area from 0 to ${k+2}`]}}})();
