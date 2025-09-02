import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import PortfolioAnalytics from '../Components/PortfolioAnalytics';
import PriceAlert from '../Components/PriceAlert';
import AlertNotification from '../Components/AlertNotification';
import { translationStrings } from '../Utils/i18n';

const AnalyticsPage = styled.div`
  background-color: rgb(48, 48, 50);
  min-height: 100vh;
  padding: 20px 0;
`;

const Header = styled.div`
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
`;

const BackLink = styled(Link)`
  color: #21ce99;
  text-decoration: none;
  font-size: 16px;
  font-weight: 300;
  
  &:hover {
    text-decoration: underline;
  }
`;

const PageTitle = styled.h1`
  color: white;
  font-weight: 300;
  font-size: 32px;
  margin: 0;
  text-align: center;
  flex: 1;
`;

const TabContainer = styled.div`
  max-width: 1100px;
  margin: 0 auto 30px auto;
  padding: 0 20px;
`;

const TabNav = styled.div`
  display: flex;
  gap: 0;
  background-color: #2a2a2c;
  border-radius: 8px;
  padding: 4px;
  margin-bottom: 30px;
`;

const TabButton = styled.button`
  flex: 1;
  padding: 12px 20px;
  background-color: ${props => props.active ? '#21ce99' : 'transparent'};
  color: ${props => props.active ? 'white' : '#aaa'};
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  font-weight: 300;
  transition: all 0.3s ease;
  
  &:hover {
    color: white;
    background-color: ${props => props.active ? '#21ce99' : '#333'};
  }
`;

const TabContent = styled.div`
  min-height: 400px;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 60px 20px;
  color: #aaa;
`;

const EmptyStateIcon = styled.div`
  font-size: 48px;
  margin-bottom: 20px;
`;

const EmptyStateTitle = styled.h3`
  color: white;
  font-weight: 300;
  margin-bottom: 10px;
`;

const EmptyStateText = styled.p`
  font-size: 16px;
  line-height: 1.5;
  max-width: 400px;
  margin: 0 auto 30px auto;
`;

const ActionButton = styled(Link)`
  display: inline-block;
  background-color: #21ce99;
  color: white;
  padding: 12px 24px;
  text-decoration: none;
  border-radius: 4px;
  font-weight: 300;
  transition: background-color 0.3s ease;
  
  &:hover {
    background-color: #1bb886;
  }
`;

const AlertsSection = styled.div`
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 20px;
`;

const AlertsSummary = styled.div`
  background-color: #2a2a2c;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
`;

const AlertMetric = styled.div`
  text-align: center;
`;

const AlertMetricValue = styled.div`
  font-size: 24px;
  font-weight: bold;
  color: ${props => 
    props.type === 'active' ? '#21ce99' :
    props.type === 'triggered' ? '#ff6b35' : 'white'
  };
  margin-bottom: 5px;
`;

const AlertMetricLabel = styled.div`
  color: #aaa;
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 1px;
`;

class Analytics extends Component {
  constructor(props) {
    super(props);
    this.state = {
      activeTab: 'analytics',
      alertsSummary: {
        total: 0,
        active: 0,
        triggered: 0
      }
    };
  }

  componentDidMount() {
    this.loadAlertsSummary();
  }

  loadAlertsSummary = () => {
    try {
      const savedAlerts = localStorage.getItem('priceAlerts');
      if (savedAlerts) {
        const alerts = JSON.parse(savedAlerts);
        const summary = {
          total: alerts.length,
          active: alerts.filter(alert => alert.status === 'active').length,
          triggered: alerts.filter(alert => alert.status === 'triggered').length
        };
        this.setState({ alertsSummary: summary });
      }
    } catch (error) {
      console.error('Error loading alerts summary:', error);
    }
  }

  handleTabChange = (tab) => {
    this.setState({ activeTab: tab });
  }

  hasCoins = () => {
    const { coinz } = this.props;
    return coinz && Object.keys(coinz).length > 0;
  }

  renderEmptyState = (type) => {
    const string = translationStrings();
    
    if (type === 'analytics') {
      return (
        <EmptyState>
          <EmptyStateIcon>📊</EmptyStateIcon>
          <EmptyStateTitle>No Portfolio Data</EmptyStateTitle>
          <EmptyStateText>
            Start by adding some cryptocurrencies to your portfolio to see 
            detailed analytics and performance metrics.
          </EmptyStateText>
          <ActionButton to="/menu">Add Your First Coin</ActionButton>
        </EmptyState>
      );
    }

    return (
      <EmptyState>
        <EmptyStateIcon>🔔</EmptyStateIcon>
        <EmptyStateTitle>No Alerts Set</EmptyStateTitle>
        <EmptyStateText>
          Set up price alerts for your cryptocurrencies to get notified 
          when they reach your target prices.
        </EmptyStateText>
        <ActionButton to="/">View Portfolio</ActionButton>
      </EmptyState>
    );
  }

  renderAnalytics = () => {
    if (!this.hasCoins()) {
      return this.renderEmptyState('analytics');
    }

    return (
      <PortfolioAnalytics
        coinz={this.props.coinz}
        marketData={this.props.marketData}
        exchangeRate={this.props.exchangeRate}
        currency={this.props.currency}
      />
    );
  }

  renderAlerts = () => {
    const { alertsSummary } = this.state;

    return (
      <AlertsSection>
        <AlertsSummary>
          <AlertMetric>
            <AlertMetricValue>{alertsSummary.total}</AlertMetricValue>
            <AlertMetricLabel>Total Alerts</AlertMetricLabel>
          </AlertMetric>
          <AlertMetric>
            <AlertMetricValue type="active">{alertsSummary.active}</AlertMetricValue>
            <AlertMetricLabel>Active</AlertMetricLabel>
          </AlertMetric>
          <AlertMetric>
            <AlertMetricValue type="triggered">{alertsSummary.triggered}</AlertMetricValue>
            <AlertMetricLabel>Triggered</AlertMetricLabel>
          </AlertMetric>
        </AlertsSummary>

        {!this.hasCoins() ? (
          this.renderEmptyState('alerts')
        ) : (
          <div>
            <p style={{ color: '#aaa', textAlign: 'center', marginBottom: '30px' }}>
              Visit individual coin pages to set up price alerts, or manage existing alerts below.
            </p>
            {/* This would show a list of all alerts across all coins */}
            {alertsSummary.total === 0 ? (
              this.renderEmptyState('alerts')
            ) : (
              <div style={{ color: 'white', textAlign: 'center', padding: '40px' }}>
                <p>Alert management interface would go here.</p>
                <p style={{ color: '#aaa', fontSize: '14px' }}>
                  For now, manage alerts on individual coin detail pages.
                </p>
              </div>
            )}
          </div>
        )}
      </AlertsSection>
    );
  }

  render() {
    const { activeTab } = this.state;
    const string = translationStrings();

    return (
      <AnalyticsPage>
        <AlertNotification />
        
        <Header>
          <BackLink to="/">← Back to Portfolio</BackLink>
          <PageTitle>Analytics Dashboard</PageTitle>
          <div style={{ width: '150px' }} /> {/* Spacer for centering */}
        </Header>

        <TabContainer>
          <TabNav>
            <TabButton 
              active={activeTab === 'analytics'}
              onClick={() => this.handleTabChange('analytics')}
            >
              📊 Portfolio Analytics
            </TabButton>
            <TabButton 
              active={activeTab === 'alerts'}
              onClick={() => this.handleTabChange('alerts')}
            >
              🔔 Price Alerts
            </TabButton>
          </TabNav>

          <TabContent>
            {activeTab === 'analytics' && this.renderAnalytics()}
            {activeTab === 'alerts' && this.renderAlerts()}
          </TabContent>
        </TabContainer>
      </AnalyticsPage>
    );
  }
}

export default Analytics;