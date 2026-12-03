// filter jobs by trade area
const filterTradeSelect = document.getElementById('filter-trade');
const jobRows = document.querySelectorAll('#job-table tbody tr');

filterTradeSelect.addEventListener('change', function() {
    const selectedTrade = this.value;
    let countVisibleJobs = 0;

    jobRows.forEach(row => {
        const tradeArea = row.querySelector('td:nth-child(3)').textContent;
        if (selectedTrade === '' || tradeArea === selectedTrade) {
            row.style.display = ''; 
            countVisibleJobs++;

        } else {
            row.style.display = 'none'; 
        }  
    });

    document.getElementById('no-jobs-message').style.display = countVisibleJobs === 0 ? 'block' : 'none';

});
