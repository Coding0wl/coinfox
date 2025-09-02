import { triggerPriceAlert } from '../Components/AlertNotification';
import { isUserSignedIn, getFile, putFile } from 'blockstack';

const ALERTS_STORAGE_KEY = 'priceAlerts';
const GAIA_ALERTS_FILE = 'alerts.json';

export const AlertHelpers = {
  // Local Storage Methods
  getLocalAlerts: () => {
    try {
      const alerts = localStorage.getItem(ALERTS_STORAGE_KEY);
      return alerts ? JSON.parse(alerts) : [];
    } catch (error) {
      console.error('Error loading local alerts:', error);
      return [];
    }
  },

  saveLocalAlerts: (alerts) => {
    try {
      localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alerts));
      return true;
    } catch (error) {
      console.error('Error saving local alerts:', error);
      return false;
    }
  },

  // Blockstack/Gaia Storage Methods
  getGaiaAlerts: async () => {
    if (!isUserSignedIn()) {
      return [];
    }

    try {
      const decrypt = true;
      const alertsData = await getFile(GAIA_ALERTS_FILE, decrypt);
      return alertsData ? JSON.parse(alertsData) : [];
    } catch (error) {
      console.error('Error loading Gaia alerts:', error);
      return [];
    }
  },

  saveGaiaAlerts: async (alerts) => {
    if (!isUserSignedIn()) {
      return false;
    }

    try {
      const encrypt = true;
      await putFile(GAIA_ALERTS_FILE, JSON.stringify(alerts), encrypt);
      return true;
    } catch (error) {
      console.error('Error saving Gaia alerts:', error);
      return false;
    }
  },

  // Combined Methods (Blockstack if signed in, otherwise local)
  getAllAlerts: async () => {
    if (isUserSignedIn()) {
      return await AlertHelpers.getGaiaAlerts();
    } else {
      return AlertHelpers.getLocalAlerts();
    }
  },

  saveAllAlerts: async (alerts) => {
    if (isUserSignedIn()) {
      return await AlertHelpers.saveGaiaAlerts(alerts);
    } else {
      return AlertHelpers.saveLocalAlerts(alerts);
    }
  },

  // Alert Management
  addAlert: async (coinSymbol, alertType, targetPrice, currentPrice) => {
    const alert = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      coinSymbol: coinSymbol.toUpperCase(),
      alertType: alertType, // 'above' or 'below'
      targetPrice: Number(targetPrice),
      currentPrice: Number(currentPrice),
      createdAt: new Date().toISOString(),
      status: 'active',
      triggered: false
    };

    try {
      const alerts = await AlertHelpers.getAllAlerts();
      alerts.push(alert);
      const success = await AlertHelpers.saveAllAlerts(alerts);
      return success ? alert : null;
    } catch (error) {
      console.error('Error adding alert:', error);
      return null;
    }
  },

  removeAlert: async (alertId) => {
    try {
      const alerts = await AlertHelpers.getAllAlerts();
      const filteredAlerts = alerts.filter(alert => alert.id !== alertId);
      return await AlertHelpers.saveAllAlerts(filteredAlerts);
    } catch (error) {
      console.error('Error removing alert:', error);
      return false;
    }
  },

  updateAlertStatus: async (alertId, status) => {
    try {
      const alerts = await AlertHelpers.getAllAlerts();
      const alertIndex = alerts.findIndex(alert => alert.id === alertId);
      
      if (alertIndex !== -1) {
        alerts[alertIndex].status = status;
        alerts[alertIndex].triggeredAt = status === 'triggered' ? new Date().toISOString() : null;
        return await AlertHelpers.saveAllAlerts(alerts);
      }
      return false;
    } catch (error) {
      console.error('Error updating alert status:', error);
      return false;
    }
  },

  getActiveAlerts: async () => {
    try {
      const alerts = await AlertHelpers.getAllAlerts();
      return alerts.filter(alert => alert.status === 'active');
    } catch (error) {
      console.error('Error getting active alerts:', error);
      return [];
    }
  },

  // Price Monitoring
  checkPriceAlerts: async (marketData) => {
    try {
      const activeAlerts = await AlertHelpers.getActiveAlerts();
      const triggeredAlerts = [];

      for (const alert of activeAlerts) {
        const coinData = marketData[alert.coinSymbol.toLowerCase()];
        
        if (coinData && coinData.ticker && coinData.ticker.price) {
          const currentPrice = Number(coinData.ticker.price);
          let shouldTrigger = false;

          if (alert.alertType === 'above' && currentPrice >= alert.targetPrice) {
            shouldTrigger = true;
          } else if (alert.alertType === 'below' && currentPrice <= alert.targetPrice) {
            shouldTrigger = true;
          }

          if (shouldTrigger) {
            // Update alert status
            await AlertHelpers.updateAlertStatus(alert.id, 'triggered');
            
            // Trigger notification
            triggerPriceAlert(alert, currentPrice);
            
            triggeredAlerts.push({
              ...alert,
              currentPrice: currentPrice,
              triggeredAt: new Date().toISOString()
            });
          }
        }
      }

      return triggeredAlerts;
    } catch (error) {
      console.error('Error checking price alerts:', error);
      return [];
    }
  },

  // Portfolio Analysis Helpers
  calculatePortfolioMetrics: (coinz, marketData, exchangeRate = 1) => {
    if (!coinz || !marketData) return null;

    let totalValue = 0;
    let totalBasis = 0;
    let gains = 0;
    let losses = 0;
    let bestPerformer = { coin: '', gain: -Infinity };
    let worstPerformer = { coin: '', gain: Infinity };
    const performanceData = [];

    for (const coin in coinz) {
      const costBasis = coinz[coin].cost_basis;
      const hodl = coinz[coin].hodl;
      const basisForCoin = costBasis * hodl;

      if (marketData[coin] && marketData[coin].ticker) {
        const price = Number(marketData[coin].ticker.price) * exchangeRate;
        const valueForCoin = price * hodl;
        const gainLoss = valueForCoin - basisForCoin;
        const gainLossPercent = ((valueForCoin - basisForCoin) / basisForCoin) * 100;

        totalValue += valueForCoin;
        totalBasis += basisForCoin;

        if (gainLoss > 0) gains += gainLoss;
        else losses += Math.abs(gainLoss);

        // Track best/worst performers
        if (gainLossPercent > bestPerformer.gain) {
          bestPerformer = { coin, gain: gainLossPercent, value: valueForCoin };
        }
        if (gainLossPercent < worstPerformer.gain) {
          worstPerformer = { coin, gain: gainLossPercent, value: valueForCoin };
        }

        performanceData.push({
          coin,
          value: valueForCoin,
          basis: basisForCoin,
          gain: gainLoss,
          gainPercent: gainLossPercent,
          hodl
        });
      } else {
        totalBasis += basisForCoin;
      }
    }

    const totalGainLoss = totalValue - totalBasis;
    const totalGainLossPercent = totalBasis > 0 ? (totalGainLoss / totalBasis) * 100 : 0;
    
    // Calculate diversification (Herfindahl-Hirschman Index)
    let hhi = 0;
    performanceData.forEach(coin => {
      const share = totalValue > 0 ? (coin.value / totalValue) * 100 : 0;
      hhi += Math.pow(share, 2);
    });

    const diversificationScore = hhi > 0 ? Math.max(0, 100 - (hhi / 100)) : 0;

    return {
      totalValue,
      totalBasis,
      totalGainLoss,
      totalGainLossPercent,
      gains,
      losses,
      bestPerformer: bestPerformer.gain > -Infinity ? bestPerformer : null,
      worstPerformer: worstPerformer.gain < Infinity ? worstPerformer : null,
      diversificationScore,
      performanceData,
      coinCount: performanceData.length
    };
  },

  // Time-based performance tracking
  getHistoricalPerformance: (days = 30) => {
    try {
      const key = `portfolio_history_${days}d`;
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading historical performance:', error);
      return [];
    }
  },

  saveHistoricalPerformance: (portfolioValue, days = 30) => {
    try {
      const key = `portfolio_history_${days}d`;
      const existingData = AlertHelpers.getHistoricalPerformance(days);
      
      const newDataPoint = {
        date: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
        value: portfolioValue,
        timestamp: Date.now()
      };

      // Remove existing entry for today if it exists
      const filteredData = existingData.filter(
        point => point.date !== newDataPoint.date
      );

      // Add new data point
      filteredData.push(newDataPoint);

      // Keep only the last N days
      const sortedData = filteredData
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(-days);

      localStorage.setItem(key, JSON.stringify(sortedData));
      return true;
    } catch (error) {
      console.error('Error saving historical performance:', error);
      return false;
    }
  },

  // Risk assessment
  calculateRiskMetrics: (performanceData) => {
    if (!performanceData || performanceData.length === 0) {
      return { risk: 'low', score: 0, factors: [] };
    }

    const factors = [];
    let riskScore = 0;

    // Concentration risk
    const maxAllocation = Math.max(...performanceData.map(coin => 
      coin.value / performanceData.reduce((sum, c) => sum + c.value, 0) * 100
    ));

    if (maxAllocation > 50) {
      factors.push('High concentration in single asset');
      riskScore += 30;
    } else if (maxAllocation > 30) {
      factors.push('Moderate concentration risk');
      riskScore += 15;
    }

    // Volatility risk (based on gain/loss percentages)
    const gainLossPercentages = performanceData.map(coin => coin.gainPercent);
    const avgGainLoss = gainLossPercentages.reduce((sum, pct) => sum + pct, 0) / gainLossPercentages.length;
    const variance = gainLossPercentages.reduce((sum, pct) => sum + Math.pow(pct - avgGainLoss, 2), 0) / gainLossPercentages.length;
    const volatility = Math.sqrt(variance);

    if (volatility > 100) {
      factors.push('High volatility in holdings');
      riskScore += 25;
    } else if (volatility > 50) {
      factors.push('Moderate volatility');
      riskScore += 10;
    }

    // Small portfolio size risk
    const totalValue = performanceData.reduce((sum, coin) => sum + coin.value, 0);
    if (totalValue < 1000) {
      factors.push('Small portfolio size');
      riskScore += 10;
    }

    // Determine risk level
    let risk = 'low';
    if (riskScore >= 40) risk = 'high';
    else if (riskScore >= 20) risk = 'medium';

    return {
      risk,
      score: Math.min(100, riskScore),
      factors: factors.length > 0 ? factors : ['Portfolio appears well-balanced']
    };
  }
};

export default AlertHelpers;