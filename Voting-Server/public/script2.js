// script.js
// Get the button element by its ID
// http://192.168.1.3/
import { converter } from './library/convertbintohex.js'
const hardwareIP = "192.168.1.3"; // Replace with your hardware IP address
const secret = "abcd";

const latchingButton = document.getElementById('latchingButton');
const setallhigh = document.getElementById('set-all-high');

// Add a click event listener to the button
latchingButton.addEventListener('click', () => {
    // Toggle the 'pressed' class on the button element
    latchingButton.classList.toggle('pressed');
    
    // Check if the 'pressed' class is currently on the element
    if (latchingButton.classList.contains('pressed')) {
        // If it's pressed, change the text to 'Master On'
        latchingButton.textContent = 'Master On';

        socket.emit('setHigh');

    } else {
        // If it's not pressed, change the text back to 'Master Off'
        latchingButton.textContent = 'Master Off';

        socket.emit('setLow');

    }
});

setallhigh.addEventListener('click', () => {
    socket.emit('allhigh');
})


document.getElementById('captureBtn').addEventListener('click', () => {
    html2canvas(document.body).then(canvas => {
        // Append the screenshot to the page
        //document.body.appendChild(canvas);

        // Or save as an image
        const link = document.createElement('a');
        link.download = 'screenshot.png';
        link.href = canvas.toDataURL();
        link.click();
    });
});

socket.on('masteroff', ()=> {
    
    latchingButton.classList.remove('pressed');
    latchingButton.textContent = 'Master Off';
});

document.getElementById('random-Output').addEventListener('click', () => {
    socket.emit('randomOutputs');
});

