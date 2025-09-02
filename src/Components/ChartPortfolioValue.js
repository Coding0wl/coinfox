import React, { Component } from 'react';
import Highcharts from 'highcharts';
import styled from 'styled-components';
import AlertHelpers from '../Utils/alertHelpers';

const ChartWrapper = styled.div`
  background-color: #2a2a2c;
  border-radius: 8px;
  padding: 20px;
  margin: 20px 0;
`;

const ChartHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
`;

const ChartTitle = styled.h3`
  color: white;
  font-weight: 300;
  margin: 0;
`;

const TimeFrameButtons = styled.div`
  display: flex;
  gap: 10px;
`;

const TimeFrameButton = styled.button`
  background-color: ${props => props.active ? '#21ce99' : '#333'};
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  
  &:hover {
    background-color: ${props => props.active ? '#21ce99' : '#555'};
  }
`;

const ChartContainer = styled.div`
  min-height: 300px;
  width: 100%;
`;

const ChartMetrics = styled.div`
  display: flex;
  justify-content: space-around;
  margin-top: 15px;
  padding: 15px 0;
  border-top: 1px solid #404040;
`;

const Metric = styled.div`
  text-align: center;
`;

const MetricValue = styled.div`
  color: ${props => 
    props.positive ? '#21ce99' : 
    props.negative ? '#ff4444' : 'white'
  };
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 5px;
`;

const MetricLabel = styled.div`
  color: #aaa;
  font-size: 12px;
  text-transform: uppercase;
`;

class ChartPortfolioValue extends Component {
  constructor(props) {
    super(props);
    this.state = {
      timeFrame: '30d',
      chartData: [],
      chart: null,
      metrics: {
        currentValue: 0,
        change: 0,
        changePercent: 0,
        highValue: 0,
        lowValue: 0
      }
    };
  }

  componentDidMount() {
    this.loadChartData();
    this.calculateCurrentValue();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.coinz !== this.props.coinz || 
        prevProps.marketData !== this.props.marketData ||
        prevProps.exchangeRate !== this.props.exchangeRate) {
      this.calculateCurrentValue();
    }
  }

  componentWillUnmount() {
    if (this.state.chart) {
      this.state.chart.destroy();
    }
  }

  calculateCurrentValue = () => {
    const { coinz, marketData, exchangeRate } = this.props;
    
    if (!coinz || !marketData) return;

    let totalValue = 0;
    for (const coin in coinz) {
      const hodl = coinz[coin].hodl;
      if (marketData[coin] && marketData[coin].ticker) {
        const price = Number(marketData[coin].ticker.price) * exchangeRate;
        totalValue += price * hodl;
      }
    }

    // Save current value for historical tracking
    AlertHelpers.saveHistoricalPerformance(totalValue);
    
    this.setState(prevState => ({
      metrics: {
        ...prevState.metrics,
        currentValue: totalValue
      }
    }));
  }

  loadChartData = () => {
    const days = this.getDaysFromTimeFrame();
    const historicalData = AlertHelpers.getHistoricalPerformance(days);
    
    if (historicalData.length === 0) {
      // No historical data available, create chart with current value only
      this.createEmptyChart();
      return;
    }

    const chartData = historicalData.map(point => [
      new Date(point.date).getTime(),
      point.value
    ]);

    this.setState({ chartData }, () => {
      this.calculateMetrics(historicalData);
      this.renderChart();
    });
  }

  getDaysFromTimeFrame = () => {
    switch (this.state.timeFrame) {
      case '7d': return 7;
      case '30d': return 30;
      case '90d': return 90;
      default: return 30;
    }
  }

  calculateMetrics = (historicalData) => {
    if (historicalData.length < 2) return;

    const values = historicalData.map(point => point.value);
    const currentValue = values[values.length - 1];
    const previousValue = values[0];
    const change = currentValue - previousValue;
    const changePercent = previousValue > 0 ? (change / previousValue) * 100 : 0;
    const highValue = Math.max(...values);
    const lowValue = Math.min(...values);

    this.setState({
      metrics: {
        currentValue,
        change,
        changePercent,
        highValue,
        lowValue
      }
    });
  }

  createEmptyChart = () => {
    const { metrics } = this.state;
    const currentTime = new Date().getTime();
    
    // Create a simple chart showing current value with minimal historical context
    const emptyData = [
      [currentTime - (24 * 60 * 60 * 1000), metrics.currentValue || 0], // Yesterday
      [currentTime, metrics.currentValue || 0] // Today
    ];

    this.setState({ chartData: emptyData }, () => {
      this.renderChart();
    });
  }

  renderChart = () => {
    const { chartData } = this.state;
    const { currency } = this.props;

    if (!chartData || chartData.length === 0) return;

    // Determine chart color based on performance
    const firstValue = chartData[0] ? chartData[0][1] : 0;
    const lastValue = chartData[chartData.length - 1] ? chartData[chartData.length - 1][1] : 0;
    const isPositive = lastValue >= firstValue;
    const chartColor = isPositive ? '#21ce99' : '#ff4444';

    const chartOptions = {
      credits: { enabled: false },
      chart: {
        type: 'areaspline',
        backgroundColor: 'transparent',
        height: 300,
        zoomType: 'x'
      },
      title: { text: null },
      xAxis: {
        type: 'datetime',
        labels: { 
          style: { color: '#777' },
          format: '{value:%m/%d}'
        },
        lineColor: '#777',
        tickColor: '#777',
        gridLineColor: '#404040'
      },
      yAxis: {
        title: {
          text: `Value (${currency || 'USD'})`,
          style: { color: '#777' }
        },
        labels: { 
          style: { color: '#777' },
          formatter: function() {
            return '$' + Highcharts.numberFormat(this.value, 0, '.', ',');
          }
        },
        gridLineColor: '#404040'
      },
      legend: { enabled: false },
      tooltip: {
        backgroundColor: '#2a2a2c',
        borderColor: '#555',
        style: { color: 'white' },
        formatter: function() {
          return '<b>Portfolio Value</b><br/>' +
                 Highcharts.dateFormat('%A, %b %e, %Y', this.x) + '<br/>' +
                 '<span style="color:' + chartColor + '">' +
                 '$' + Highcharts.numberFormat(this.y, 2, '.', ',') + '</span>';
        }
      },
      plotOptions: {
        areaspline: {
          color: chartColor,
          fillColor: {
            linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
            stops: [
              [0, Highcharts.Color(chartColor).setOpacity(0.3).get('rgba')],
              [1, Highcharts.Color(chartColor).setOpacity(0.05).get('rgba')]
            ]
          },
          marker: { 
            enabled: false,
            states: {
              hover: { enabled: true, radius: 4 }
            }
          },
          lineWidth: 2,
          threshold: null
        }
      },
      series: [{
        name: 'Portfolio Value',
        data: chartData
      }]
    };

    // Clean up existing chart
    if (this.state.chart) {
      this.state.chart.destroy();
    }

    // Create new chart
    if (this.chartContainer) {
      const chart = Highcharts.chart(this.chartContainer, chartOptions);
      this.setState({ chart });
    }
  }

  handleTimeFrameChange = (timeFrame) => {
    this.setState({ timeFrame }, () => {
      this.loadChartData();
    });
  }

  formatCurrency = (value) => {
    const { currency } = this.props;
    const symbol = currency === 'USD' ? '$' : currency + ' ';
    return symbol + value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  formatPercentage = (value) => {
    const sign = value >= 0 ? '+' : '';
    return sign + value.toFixed(2) + '%';
  }

  render() {
    const { timeFrame, metrics } = this.state;

    return (
      <ChartWrapper>
        <ChartHeader>
          <ChartTitle>Portfolio Performance</ChartTitle>
          <TimeFrameButtons>
            {['7d', '30d', '90d'].map(tf => (
              <TimeFrameButton
                key={tf}
                active={timeFrame === tf}
                onClick={() => this.handleTimeFrameChange(tf)}
              >
                {tf}
              </TimeFrameButton>
            ))}
          </TimeFrameButtons>
        </ChartHeader>

        <ChartContainer>
          <div 
            ref={el => this.chartContainer = el}
            style={{ width: '100%', height: '300px' }}
          />
        </ChartContainer>

        <ChartMetrics>
          <Metric>
            <MetricValue>{this.formatCurrency(metrics.currentValue)}</MetricValue>
            <MetricLabel>Current Value</MetricLabel>
          </Metric>
          <Metric>
            <MetricValue 
              positive={metrics.change >= 0}
              negative={metrics.change < 0}
            >
              {this.formatCurrency(Math.abs(metrics.change))}
            </MetricValue>
            <MetricLabel>{timeFrame} Change</MetricLabel>
          </Metric>
          <Metric>
            <MetricValue 
              positive={metrics.changePercent >= 0}
              negative={metrics.changePercent < 0}
            >
              {this.formatPercentage(metrics.changePercent)}
            </MetricValue>
            <MetricLabel>Percentage</MetricLabel>
          </Metric>
          {metrics.highValue > 0 && (
            <Metric>
              <MetricValue>{this.formatCurrency(metrics.highValue)}</MetricValue>
              <MetricLabel>{timeFrame} High</MetricLabel>
            </Metric>
          )}
        </ChartMetrics>
      </ChartWrapper>
    );
  }
}

export default ChartPortfolioValue;