let chart = null;

function fmt(v) {
  return (v !== null && v !== undefined) ? Number(v).toFixed(2) : 'No data';
}

function showMessage(type, text) {
  const box = document.getElementById('message');
  box.className = `message ${type}`;
  box.innerHTML = `
    <span class="icon">${type === 'error' ? '' : ''}</span>
    <span>${text}</span>
  `;
}

function hideMessage() {
  const box = document.getElementById('message');
  box.className = 'message hidden';
  box.innerHTML = '';
}

function clearUI() {
  document.getElementById('stats').innerHTML = '';
  if (chart) {
    chart.destroy();
    chart = null;
  }
}

document.getElementById('filterForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  hideMessage();

  const field = document.getElementById('field').value;
  const chartType = document.getElementById('chartType').value; 
  const start = document.getElementById('start_date').value;
  const end = document.getElementById('end_date').value;

  if (!start || !end) {
    clearUI();
    return showMessage('error', 'Please select both start and end dates.');
  }
  if (start > end) {
    clearUI();
    return showMessage('error', 'Start date cannot be later than end date.');
  }

  try {
    const params = new URLSearchParams({
      field,
      start_date: start,
      end_date: end,
      page: '1',
      limit: '1000'
    });

    const resData = await fetch(`/api/measurements?${params}`);
    const jsonData = await resData.json();
    if (!resData.ok) throw jsonData;

    const data = jsonData.data;

    const resMetrics = await fetch(`/api/measurements/metrics?${params}`);
    const metrics = await resMetrics.json();

    document.getElementById('stats').innerHTML = `
      <div class="row">
        <div><b>Records:</b> ${metrics.count}</div>
        <div><b>Average:</b> ${fmt(metrics.avg)}</div>
        <div><b>Min:</b> ${fmt(metrics.min)}</div>
        <div><b>Max:</b> ${fmt(metrics.max)}</div>
        <div><b>Std Dev:</b> ${fmt(metrics.stdDev)}</div>
      </div>
    `;

    const labels = data.map(d => new Date(d.timestamp).toLocaleDateString('en-US'));
    const values = data.map(d => d[field]);

    if (chart) chart.destroy();

    const ctx = document.getElementById('myChart').getContext('2d');

    const datasetCommon = {
      label: `${field} (${chartType.toUpperCase()})`,
      data: values
    };

    const dataset =
      chartType === 'line'
        ? {
            ...datasetCommon,
            borderColor: '#2f9c41',
            backgroundColor: 'rgba(47,156,65,0.14)',
            tension: 0.2,
            fill: true
          }
        : {
            ...datasetCommon,
            backgroundColor: 'rgba(47,156,65,0.35)',
            borderColor: '#2f9c41',
            borderWidth: 1
          };

    chart = new Chart(ctx, {
      type: chartType,
      data: {
        labels,
        datasets: [dataset]
      },
      options: {
        responsive: true,
        scales: {
          x: { title: { display: true, text: 'Date' } },
          y: { title: { display: true, text: 'Value' }, beginAtZero: false }
        }
      }
    });

    showMessage('success', `${chartType === 'bar' ? 'Bar' : 'Line'} chart loaded successfully.`);

  } catch (err) {
    clearUI();
    const msg =
      err?.error ||
      err?.message ||
      'Failed to load data. Please check the server or date range.';
    showMessage('error', msg);
  }
});
