const socket = io();

document.addEventListener('DOMContentLoaded', () => {
    const outputGrid = document.getElementById('outputGrid');
    const selectedParticipantDiv = document.getElementById('selectedParticipant');
    const selectParticipantButton = document.getElementById('selectParticipantButton');
    const participantModal = document.getElementById('participantModal');
    const participantList = document.getElementById('participantList');
    const closeModal = document.querySelector('.close');
    let patternActive = false; // Flag to check if the pattern is running
    const totalVotesSpan = document.getElementById('totalVotes');
    const resetButton = document.getElementById('resetButton');

    // List of participants (you can add more participants here)
    const participants = [
        "Fomula Kasut Sekola",
        "KulitLestari",
        "SPRAY FRESH",
        "GuardFlow",
        "ARMOMET",
        "CO₂ Mortar",
        "NodeReveal™",
        "Wondaleaf Adhesive ",
        "REBOOZ HydrogenTechnology"
        // Add more participants as needed
    ];

    // Populate the participant list in the modal
    participants.forEach(participant => {
        const li = document.createElement('li');
        li.textContent = participant;
        li.addEventListener('click', () => {
            selectedParticipantDiv.textContent = participant;
            participantModal.style.display = "none";
        });
        participantList.appendChild(li);
    });

    // Initialize vote chart
    const ctx = document.getElementById('voteChart').getContext('2d');
    const voteChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Item 1'],
            datasets: [
                {
                    label: 'No',
                    backgroundColor: 'rgba(231, 76, 60, 0.8)',
                    data: [0]
                },
                {
                    label: 'Yes',
                    backgroundColor: 'rgba(46, 204, 113, 0.8)',
                    data: [0]
                }
            ]
        },
        options: {
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });

    // Create grid of outputs for 100 voters
    for (let i = 1; i <= 100; i++) {
        const div = document.createElement('div');
        div.className = 'output';
        div.id = `output${i}`;
        div.innerHTML = `<i class="fas fa-user"></i>`;
        outputGrid.appendChild(div);
    }

    // Initialize all icons to a visible color
    const icons = document.querySelectorAll('.fa-user');
    icons.forEach(icon => {
        icon.style.color = '#ccc';  // Set default color to grey
    });

    // Show the modal when the select participant button is clicked
    selectParticipantButton.addEventListener('click', () => {
        participantModal.style.display = "block";
    });

    // Close the modal when the close button is clicked
    closeModal.addEventListener('click', () => {
        participantModal.style.display = "none";
    });

    // Close the modal when the user clicks outside the modal content
    window.addEventListener('click', (event) => {
        if (event.target === participantModal) {
            participantModal.style.display = "none";
        }
    });

    // Update the grid based on the votes
    socket.on('updateVotes', ({ votes, totalVotes }) => {
        if (!patternActive) {  // Only update if pattern is not active
            votes.forEach((voteCount, index) => {
                const outputDiv = document.getElementById(`output${index + 1}`);
                const icon = outputDiv.querySelector('.fa-user');
                if (voteCount > 0) {
                    icon.style.color = '#4CAF50';  // Green color for voted
                } else {
                    icon.style.color = '#ccc';  // Grey color for not voted
                }
            });
            totalVotesSpan.textContent = totalVotes;

            // Update the chart
            voteChart.data.datasets[0].data = [votes.filter(v => v === 0).length];
            voteChart.data.datasets[1].data = [votes.filter(v => v > 0).length];
            voteChart.update();
        }
    });

    // Handle reset button click
    resetButton.addEventListener('click', () => {
        socket.emit('resetVotes');
        icons.forEach(icon => {
            icon.style.color = '#ccc';  // Reset all icons to grey
        });
    });

        // Function to format date and time
        function formatDateTime() {
            const now = new Date();
            const date = now.toLocaleDateString();
            const time = now.toLocaleTimeString();
            return `${date} - ${time}`;
        }
    
        // Function to update the time display
        function updateTimeDisplay() {
            const timeDisplay = document.getElementById('timeDisplay');
            timeDisplay.textContent = formatDateTime();
        }
    
        // Initial time display update
        updateTimeDisplay();
    
        // Update the time display every second
        setInterval(updateTimeDisplay, 1000);

        // Update person icons when the server sends the update
    socket.on('updatePersonIcon', ({ id, state }) => {
        patternActive = true; // Pattern is running
        const iconElement = document.getElementById(`output${id}`).querySelector('.fa-user');
        if (state === 1) {
            iconElement.style.color = '#4CAF50';  // Green color when turned ON
        } else {
            iconElement.style.color = '#ccc';  // Grey color when turned OFF
        }
    });


    // When the pattern ends, reset the flag
    socket.on('patternEnd', () => {
        patternActive = false; // Pattern has ended, votes can be displayed again
        socket.emit('requestVotes'); // Re-fetch and display the current votes requestVotesrequestVotes
    });

    // Emit pattern events to the server
    document.getElementById('pattern1').addEventListener('click', () => {
        socket.emit('pattern1');
    });

    document.getElementById('pattern2').addEventListener('click', () => {
        socket.emit('pattern2');
    });

    document.getElementById('pattern3').addEventListener('click', () => {
        socket.emit('pattern3');
    });

    document.getElementById('pattern4').addEventListener('click', () => {
        socket.emit('pattern4');
    });
/*
    document.getElementById('pattern5').addEventListener('click', () => {
        socket.emit('pattern5');
    });
*/
    document.getElementById('stopPatternid').addEventListener('click', () => {
        socket.emit('patternStopper');
        console.log("stopPatternid is clicked")
        //document.getElementById('stopPatternid').classList.toggle('stopPatternpressed');
    });
});
