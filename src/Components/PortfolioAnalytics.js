import React, { Component } from 'react';
import styled from 'styled-components';
import Highcharts from 'highcharts';
import { translationStrings } from '../Utils/i18n';
import AlertHelpers from '../Utils/alertHelpers';
import { $currencySymbol } from '../Utils/Helpers';

const AnalyticsWrapper = styled.div`
  margin: 20px auto;
  max-width: 1100px;
  padding: 0 20px;
`;

const Title = styled.h2`
  color: white;
  font-weight: 300;
  margin-bottom: 30px;
  text-align: center;
`;

const MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 40px;
`;

const MetricCard = styled.div`
  background-color: #2a2a2c;
  padding: 20px;
  border-radius: 8px;
  border: 1px solid #404040;
`;

const MetricTitle = styled.h3`
  color: white;
  font-size: 14px;
  font-weight: 300;
  margin: 0 0 10px 0;
  text-transform: uppercase;
  letter-spacing: 1px;
`;

const MetricValue = styled.div`
  color: ${props => 
    props.positive ? '#21ce99' : 
    props.negative ? '#ff4444' : 'white'
  };
  font-size: ${props => props.large ? '28px' : '20px'};
  font-weight: bold;
  margin-bottom: 5px;
`;

const MetricSubtext = styled.div`
  color: #aaa;
  font-size: 12px;
  margin-top: 5px;
`;

const PerformanceSection = styled.div`
  margin-bottom: 40px;
`;

const SectionTitle = styled.h3`
  color: white;
  font-weight: 300;
  margin-bottom: 20px;
  font-size: 18px;
`;

const PerformanceTable = styled.div`
  background-color: #2a2a2c;
  border-radius: 8px;
  overflow: hidden;
`;

const TableHeader = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 1fr;
  background-color: #333;
  padding: 15px 20px;
  font-weight: bold;
  color: white;
  font-size: 14px;
  
  @media (max-width: 600px) {
    grid-template-columns: 2fr 1fr 1fr;
    
    .hide-mobile {
      display: none;
    }
  }
`;

const TableRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 1fr;
  padding: 15px 20px;
  border-bottom: 1px solid #333;
  color: white;
  
  &:hover {
    background-color: #333;
  }
  
  &:last-child {
    border-bottom: none;
  }
  
  @media (max-width: 600px) {
    grid-template-columns: 2fr 1fr 1fr;
    
    .hide-mobile {
      display: none;
    }
  }
`;

const CoinSymbol = styled.span`
  text-transform: uppercase;
  font-weight: bold;
`;

const GainLoss = styled.span`
  color: ${props => props.positive ? '#21ce99' : '#ff4444'};
  font-weight: bold;
`;

const ChartContainer = styled.div`
  background-color: #2a2a2c;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 30px;
  min-height: 400px;
`;

const TimeFrameSelector = styled.div`
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  justify-content: center;
`;

const TimeFrameButton = styled.button`
  background-color: ${props => props.active ? '#21ce99' : '#333'};
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  
  &:hover {
    background-color: ${props => props.active ? '#21ce99' : '#555'};
  }
`;

const RiskIndicator = styled.div`
  display: flex;
  align-items: center;
  margin-top: 10px;
`;

const RiskBadge = styled.span`
  background-color: ${props => 
    props.risk === 'high' ? '#ff4444' :
    props.risk === 'medium' ? '#ff9944' : '#21ce99'
  };
  color: white;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
  text-transform: uppercase;
  margin-right: 10px;
`;

const RiskFactors = styled.ul`
  color: #aaa;
  font-size: 12px;
  margin: 10px 0 0 0;
  padding-left: 20px;
`;

class PortfolioAnalytics extends Component {
  constructor(props) {
    super(props);
    this.state = {
      timeFrame: '30d',
      portfolioMetrics: null,
      historicalData: [],
      riskMetrics: null,
      performanceChart: null
    };
  }

  componentDidMount() {
    this.calculateMetrics();
    this.loadHistoricalData();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.coinz !== this.props.coinz || 
        prevProps.marketData !== this.props.marketData) {
      this.calculateMetrics();
    }
  }

  calculateMetrics = () => {
    const { coinz, marketData, exchangeRate } = this.props;
    
    if (!coinz || !marketData) return;

    const portfolioMetrics = AlertHelpers.calculatePortfolioMetrics(
      coinz, 
      marketData, 
      exchangeRate
    );

    if (portfolioMetrics) {
      const riskMetrics = AlertHelpers.calculateRiskMetrics(portfolioMetrics.performanceData);
      
      this.setState({ 
        portfolioMetrics, 
        riskMetrics 
      });

      // Save current portfolio value for historical tracking
      AlertHelpers.saveHistoricalPerformance(portfolioMetrics.totalValue);
    }
  }

  loadHistoricalData = () => {
    const days = this.getDaysFromTimeFrame(this.state.timeFrame);
    const historicalData = AlertHelpers.getHistoricalPerformance(days);
    this.setState({ historicalData }, () => {
      this.renderPerformanceChart();
    });
  }

  getDaysFromTimeFrame = (timeFrame) => {
    switch (timeFrame) {
      case '7d': return 7;
      case '30d': return 30;
      case '90d': return 90;
      default: return 30;
    }
  }

  handleTimeFrameChange = (timeFrame) => {
    this.setState({ timeFrame }, () => {
      this.loadHistoricalData();
    });
  }

  renderPerformanceChart = () => {
    const { historicalData } = this.state;
    const { currency } = this.props;
    
    if (historicalData.length === 0) return;

    const chartData = historicalData.map(point => [
      new Date(point.date).getTime(),
      point.value
    ]);

    const chartOptions = {
      chart: {
        type: 'areaspline',
        backgroundColor: 'transparent',
        height: 300
      },
      title: {
        text: 'Portfolio Performance Over Time',
        style: { color: 'white' }
      },
      xAxis: {
        type: 'datetime',
        labels: { style: { color: '#aaa' } },
        gridLineColor: '#404040'
      },
      yAxis: {
        title: {
          text: `Value (${currency || 'USD'})`,
          style: { color: 'white' }
        },
        labels: { style: { color: '#aaa' } },
        gridLineColor: '#404040'
      },
      legend: { enabled: false },
      plotOptions: {
        areaspline: {
          fillColor: {
            linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
            stops: [
              [0, 'rgba(33, 206, 153, 0.3)'],
              [1, 'rgba(33, 206, 153, 0.05)']
            ]
          },
          marker: { enabled: false },
          lineWidth: 2,
          color: '#21ce99'
        }
      },
      series: [{
        name: 'Portfolio Value',
        data: chartData
      }],
      credits: { enabled: false }
    };

    // Clear existing chart
    if (this.state.performanceChart) {
      this.state.performanceChart.destroy();
    }

    // Render new chart
    if (this.chartContainer) {
      const chart = Highcharts.chart(this.chartContainer, chartOptions);
      this.setState({ performanceChart: chart });
    }
  }

  formatCurrency = (value) => {
    const { currency } = this.props;
    const symbol = $currencySymbol(currency || 'USD');
    return `${symbol}${value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  }

  formatPercentage = (value) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
  }

  render() {
    const { portfolioMetrics, riskMetrics, timeFrame } = this.state;
    const { currency } = this.props;
    const string = translationStrings();

    if (!portfolioMetrics) {
      return (
        <AnalyticsWrapper>
          <Title>Portfolio Analytics</Title>
          <p style={{ color: 'white', textAlign: 'center' }}>
            Loading analytics data...
          </p>
        </AnalyticsWrapper>
      );
    }

    return (
      <AnalyticsWrapper>
        <Title>Portfolio Analytics</Title>

        <MetricsGrid>
          <MetricCard>
            <MetricTitle>Total Portfolio Value</MetricTitle>
            <MetricValue large>
              {this.formatCurrency(portfolioMetrics.totalValue)}
            </MetricValue>
            <MetricSubtext>
              Cost Basis: {this.formatCurrency(portfolioMetrics.totalBasis)}
            </MetricSubtext>
          </MetricCard>

          <MetricCard>
            <MetricTitle>Total Return</MetricTitle>
            <MetricValue 
              positive={portfolioMetrics.totalGainLoss > 0}
              negative={portfolioMetrics.totalGainLoss < 0}
              large
            >
              {this.formatCurrency(portfolioMetrics.totalGainLoss)}
            </MetricValue>
            <MetricSubtext>
              {this.formatPercentage(portfolioMetrics.totalGainLossPercent)}
            </MetricSubtext>
          </MetricCard>

          <MetricCard>
            <MetricTitle>Diversification Score</MetricTitle>
            <MetricValue large>
              {portfolioMetrics.diversificationScore.toFixed(1)}/100
            </MetricValue>
            <MetricSubtext>
              {portfolioMetrics.coinCount} different assets
            </MetricSubtext>
          </MetricCard>

          <MetricCard>
            <MetricTitle>Risk Assessment</MetricTitle>
            <MetricValue>
              <RiskBadge risk={riskMetrics?.risk}>
                {riskMetrics?.risk || 'unknown'} Risk
              </RiskBadge>
            </MetricValue>
            {riskMetrics?.factors && (
              <RiskFactors>
                {riskMetrics.factors.slice(0, 2).map((factor, index) => (
                  <li key={index}>{factor}</li>
                ))}
              </RiskFactors>
            )}
          </MetricCard>
        </MetricsGrid>

        <PerformanceSection>
          <SectionTitle>Portfolio Performance Chart</SectionTitle>
          <TimeFrameSelector>
            {['7d', '30d', '90d'].map(tf => (
              <TimeFrameButton
                key={tf}
                active={timeFrame === tf}
                onClick={() => this.handleTimeFrameChange(tf)}
              >
                {tf}
              </TimeFrameButton>
            ))}
          </TimeFrameSelector>
          <ChartContainer>
            <div 
              ref={el => this.chartContainer = el}
              style={{ width: '100%', height: '300px' }}
            />
          </ChartContainer>
        </PerformanceSection>

        <PerformanceSection>
          <SectionTitle>Individual Coin Performance</SectionTitle>
          <PerformanceTable>
            <TableHeader>
              <div>Asset</div>
              <div>Value</div>
              <div className="hide-mobile">Holdings</div>
              <div>Performance</div>
            </TableHeader>
            
            {portfolioMetrics.performanceData
              .sort((a, b) => b.gainPercent - a.gainPercent)
              .map(coin => (
                <TableRow key={coin.coin}>
                  <div>
                    <CoinSymbol>{coin.coin}</CoinSymbol>
                  </div>
                  <div>
                    {this.formatCurrency(coin.value)}
                  </div>
                  <div className="hide-mobile">
                    {coin.hodl.toFixed(4)}
                  </div>
                  <div>
                    <GainLoss positive={coin.gainPercent >= 0}>
                      {this.formatPercentage(coin.gainPercent)}
                    </GainLoss>
                  </div>
                </TableRow>
              ))}
          </PerformanceTable>
        </PerformanceSection>

        {(portfolioMetrics.bestPerformer || portfolioMetrics.worstPerformer) && (
          <MetricsGrid>
            {portfolioMetrics.bestPerformer && (
              <MetricCard>
                <MetricTitle>Best Performer</MetricTitle>
                <MetricValue positive large>
                  {portfolioMetrics.bestPerformer.coin.toUpperCase()}
                </MetricValue>
                <MetricSubtext>
                  {this.formatPercentage(portfolioMetrics.bestPerformer.gain)}
                </MetricSubtext>
              </MetricCard>
            )}

            {portfolioMetrics.worstPerformer && (
              <MetricCard>
                <MetricTitle>Worst Performer</MetricTitle>
                <MetricValue negative large>
                  {portfolioMetrics.worstPerformer.coin.toUpperCase()}
                </MetricValue>
                <MetricSubtext>
                  {this.formatPercentage(portfolioMetrics.worstPerformer.gain)}
                </MetricSubtext>
              </MetricCard>
            )}
          </MetricsGrid>
        )}
      </AnalyticsWrapper>
    );
  }
}

export default PortfolioAnalytics;