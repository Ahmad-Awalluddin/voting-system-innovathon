//awal
const express = require('express'); //1
const http = require('http');//
const socketIo = require('socket.io');//5
const axios = require('axios');//3
const path = require('path');//
const app = express();//2
const server = http.createServer(app);//4
const io = socketIo(server);//6
const data = require('./bintoconvert.json');

app.use(express.static('public'));

let votes = Array(100).fill(0); // Only cover up to 100 voters
let totalVotes = 0;
const maxVotes = 100;

const hardwareIP = "192.168.1.88"; // Replace with your hardware IP address
const secret = "abcd"; // Replace with your hardware secret key
const maxRetries = 3; // Number of times to retry if a request fails
const delayBetweenRetries = 500; // Delay in ms between retries
const delayBetweenOutputs = 500; // 0.5 second delay between lights
const delayBetweenOutputsPattern1 = 500;
const blockSize = 5;
let oneOutput = 'D';

// *****************************************************************************************//
// importing JSON file
const fs = require('fs');

const data1 = JSON.parse(fs.readFileSync('ledPattern/firstPattern.json', 'utf-8'));
const delay1 = 50;
const data2 = JSON.parse(fs.readFileSync('ledPattern/secPattern.json', 'utf-8')); 
const delay2 = 100;
const data3 = JSON.parse(fs.readFileSync('ledPattern/thirdPattern.json', 'utf-8'));
const delay3 = 100;
const data4 = JSON.parse(fs.readFileSync('ledPattern/fourthPattern.json', 'utf-8'));
const delay4 = 2000;

// *****************************************************************************************//

let stopPattern = false; // Global variable to control pattern execution
let loopBreaker = false; // Global variable to break loop

// Utility function to delay execution
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Function to trigger individual outputs
async function triggerOutput(index, state) {
    try {
        await axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=set_output&id=${index}&value=${state}`);
        console.log(`Output ${index} set to ${state}`);
    } catch (error) {
        console.error(`Error setting output ${index}: ${error.message}`);
    }
}

// Set output 102 to High
async function setOutputHigh() {
    try {
        await axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=set_output&id=102&value=1`);
        console.log(`Output 102 set to High`);
    } catch (error) {
        console.error(`Error setting output: ${error.message}`);
    }
}

// Set output 102 to Low
async function setOutputLow() {
    try {
        await axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=set_output&id=102&value=0`);
        console.log(`Output 102 set to Low`);
    } catch (error) {
        console.error(`Error setting output: ${error.message}`);
    }
}

// Running light pattern from output 1 to 100
//async function runPattern1() {
//    for (let i = 1; i <= 100; i++) {
//        await triggerOutput(i, 1); // Turn ON the output
//        await delay(delayBetweenOutputs); // Wait for the delay
//        await triggerOutput(i, 0); // Turn OFF the output
//    }
//}

// Function to read output states from the KC868-A series board
async function getOutputStates() {
    try {
        const response = await axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=get_outputs&id=0&value=0`);
        someshit = response.data.outputs.slice(0,100);
        console.log(response.data.outputs[103]);
        someshit[12] = response.data.outputs[102];
        someshit[20] = response.data.outputs[103];
        someshit[74] = response.data.outputs[107];
        someshit[78] = response.data.outputs[104];
        someshit[79] = response.data.outputs[105];
        someshit[93] = response.data.outputs[106];
        someshit[27] = response.data.outputs[111]
        console.log("Output frame")
        if (oneOutput === 'D') {
            console.log("Master Off");
        }else {
            console.log("Master On");
        }
        console.log(someshit)
        return someshit.slice(0, 100); // Limit to first 100 outputs
    } catch (error) {
        console.error('Error fetching output states:', error);
        return [];
    }
}

// Function to reset all outputs and ensure they are cleared
async function resetOutputs() {
    console.log("Run the first resetoutput function");
    try {
        // Send a command to turn off all outputs simultaneously
        let state102 = (await axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=get_outputs&id=0&value=0`)).data.outputs[101]
        let datacontrolArr = Array(128).fill("0");
        datacontrolArr[101] = state102.toString();
        let datacontrol = datacontrolArr.reverse().join("");
        let hexValue = BigInt("0b" + datacontrol)
        .toString(16)
        .toUpperCase()
        .padStart(32, "0");
        
        await axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=set_outputs&id=0&value=${hexValue}`);
    } catch (error) {
        console.error('Error turning off all outputs:', error);
    }

    // Verify if the reset was successful by reading the output states again
    let resetSuccessful = true;

    console.log("All outputs successfully reset.");
    return resetSuccessful;
}

async function resetOutputs2() {
    console.log("Run the second resetoutput function");
    stopPattern = true; // Stop any running patterns
    const success = await setOutputs('0'.repeat(32)); // Reset outputs to all zeros for 128 bits
    console.log('All outputs have been reset.');
    return success;
}

// Function to trigger output for specific patterns
async function triggerOutput(index, state, retries = 0) {
    try {
        const response = await axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=set_output&id=${index}&value=${state}`);
        console.log(`Output ${index} set to ${state}`);
        return response.data;
    } catch (error) {
        console.error(`Error setting output ${index}: ${error.message}`);
        if (retries < maxRetries) {
            console.log(`Retrying output ${index}... (${retries + 1}/${maxRetries})`);
            await delay(delayBetweenRetries);
            return triggerOutput(index, state, retries + 1);
        } else {
            console.error(`Failed to set output ${index} after ${maxRetries} retries`);
        }
    }
}


// Example of running a pattern
async function execute(row, delay) {
    if (loopBreaker) return;
    try {
        await axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=set_outputs&id=0&value=${row}`);
        await delay(delay);
        console.log(`Running ${row}`);
    }catch(error) {
        console.error(`Error setting output ${row}: ${error.message}`);
    }
    if (loopBreaker) return;
}

async function runPattern1() {
    loopBreaker = false;
    while(!loopBreaker){

        for (const [index, row] of data1.entries()) {
            if(loopBreaker) break;
            await execute(row,delay1);
            console.log(`Running ${row}`);
        }
    
    }
    io.emit('patternEnd');
    patterResetter();
}

// Function to trigger outputs in groups: 1-30, 31-60, 61-80, 81-100
async function runPattern2() {
    loopBreaker = false;
    while(!loopBreaker){

        for (const [index, row] of data2.entries()) {
            if(loopBreaker) break;
            await execute(row, delay2);
            console.log(`Running ${row}`);
        }
    
    }
    io.emit('patternEnd');
    patterResetter();
}

// Function to generate a random number between min and max (inclusive)
function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Function to run Pattern 3: Random on and off with 1-second delay for 1 minute
async function runPattern3() {
    loopBreaker = false;
    while(!loopBreaker){

        for (const [index, row] of data3.entries()) {
            if(loopBreaker) break;
            await execute(row, delay3);
            console.log(`Running ${row}`);
        }
    
    }
    io.emit('patternEnd');
    patterResetter();
}

// Function to set outputs using the API
async function setOutputs(value) {
    try {
        const response = await axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=set_outputs&id=0&value=${value}`);
        console.log('API Response:', response.data);
        return response.data.status === 'success';
    } catch (error) {
        console.error('Error setting outputs:', error);
        return false;
    }
}

// Function to run Pattern 4: Randomly turn on and off 4 outputs at 1-second intervals for 2 minutes
async function runPattern4() {

    loopBreaker = false;
    while(!loopBreaker){

        for (const [index, row] of data4.entries()) {
            if(loopBreaker) break;
            await execute(row, delay4);
            console.log(`Running ${row}`);
        }
    
    }
    io.emit('patternEnd');
    patterResetter();

}
// stoppattern  
async function patterResetter() {  
    loopBreaker = false;
    await set_all_output_low();   
}

async function set_all_output_low(){
    votes = Array(100).fill(0);
        totalVotes = 0;

        const resetSuccessful = await resetOutputs2();

        if (resetSuccessful) {
            // After resetting outputs, ensure the dashboard updates by re-fetching the output states
            const outputStates = await getOutputStates();
            votes = outputStates.map(state => (state === 0 ? 0 : 1));
            totalVotes = votes.reduce((sum, vote) => sum + vote, 0);
            console.log("Focus here and sit tight and buckle up votes:", votes, " totalVotes:", totalVotes);
            io.emit('updateVotes', { votes, totalVotes });
            console.log("Resetting the green logo");
        } else {
            console.error('Failed to reset outputs. Please check the hardware.');
            // Optionally: Notify the client that reset failed
        }
}

module.exports = {
    triggerOutput,
    runPattern1,
    // Add other patterns or functions as needed
};

io.on('connection', (socket) => {
    socket.on('allhigh', () => {
        axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=set_output&id=128&value=1`)
    });

    console.log('New client connected');

    socket.on('setHigh', () => {
        axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=set_output&id=102&value=1`)
            .then(response => {
                console.log('Master On response:', response.data);
                oneOutput='F';
            })
            .catch(error => {
                console.error('Error turning Master On:', error);
            });

    });

    socket.on('setLow', () => {
        axios.get(`http://${hardwareIP}/ctrl.cgi?secret=${secret}&cmd=set_output&id=102&value=0`)
            .then(response => {
                console.log('Master On response:', response.data);
                oneOutput='D';
            })
            .catch(error => {
                console.error('Error turning Master On:', error);
            });
    });

    // Send the initial vote counts to the client
    socket.emit('updateVotes', { votes, totalVotes });

    // Fetch output states every second and update clients
    const interval = setInterval(async () => {
        if (totalVotes >= maxVotes) return;

        const outputStates = await getOutputStates();

        // Update the votes based on the output states
        outputStates.forEach((state, index) => {
            if (state === 1 && votes[index] === 0) {
                votes[index]++;
                totalVotes++;
            }
        });

        // Send the updated votes to all connected clients
        io.emit('updateVotes', { votes, totalVotes });
    }, 250);

        // Trigger the running light pattern when the client requests it
    socket.on('pattern1', async () => {
        console.log('Running light pattern started');
        socket.emit('masteroff');
        await runPattern1();
    });

    // Handling new patterns
    socket.on('pattern2', () => {
        console.log('Pattern 2 started');
        socket.emit('masteroff');
        runPattern2();
    });

    socket.on('pattern3', () => {
        console.log('Pattern 3 started');
        socket.emit('masteroff');
        runPattern3();
    });

    // Handling new patterns
    socket.on('pattern4', () => {
        console.log('Pattern 4 started');
        socket.emit('masteroff');
        runPattern4();
    });

    socket.on('pattern5', () => {
        console.log('Pattern 5 started');
        socket.emit('masteroff');
        //runPattern5();
    });

    // Handle reset event
    socket.on('resetVotes', async () => {
        votes = Array(100).fill(0);
        totalVotes = 0;

        const resetSuccessful = await resetOutputs();

        if (resetSuccessful) {
            // After resetting outputs, ensure the dashboard updates by re-fetching the output states
            const outputStates = await getOutputStates();
            votes = outputStates.map(state => (state === 0 ? 0 : 1));
            totalVotes = votes.reduce((sum, vote) => sum + vote, 0);
            io.emit('updateVotes', { votes, totalVotes });
        } else {
            console.error('Failed to reset outputs. Please check the hardware.');
            // Optionally: Notify the client that reset failed
        }
    });

    socket.on('patternStopper', async () => {
        console.log('Stopping the pattern');
        loopBreaker = true;
    });

    

    socket.on('disconnect', () => {
        console.log('Client disconnected');
        clearInterval(interval);
    });

    socket.on('randomOutputs', () => {
        let num = Math.floor(Math.random() * 5) + 2;
        console.log(num)
        let hexValue = BigInt('0b' + data[num]).toString(16).toUpperCase();
        hexValue = hexValue.padStart(32, '0');
        hexValue = hexValue.slice(0, 6) + oneOutput + hexValue.slice(7);
        fetch(`http://192.168.1.88/ctrl.cgi?secret=abcd&cmd=set_outputs&id=0&value=${hexValue}`);
    });

});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

server.listen(3000, '0.0.0.0', () => {
    console.log('Voting system running on http://localhost:3000');
});
