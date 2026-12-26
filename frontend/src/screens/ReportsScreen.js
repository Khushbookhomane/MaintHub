import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import apiClient from '../api/client';
import ReportModal, { exportReportSnapshot } from '../components/ReportModal';
import { PageHeading } from '../components/DashboardShared';
import { FileText, Download, RefreshCw, Eye, Trash2, Share2 } from 'lucide-react-native';

const REPORT_TEMPLATES = [
  { title: 'Daily Operational Health Audit', desc: '24-hour continuous vibration RMS & emergency alert logs.', type: 'Daily' },
  { title: 'Weekly Reliability Summary', desc: 'MTBF uptime analysis, completed tasks & technician expenses.', type: 'Weekly' },
  { title: 'Monthly ISO 10816 Audit', desc: 'Vibration severity zone compliance & RUL degradation curve.', type: 'Monthly' }
];

export const ReportsScreen = () => {
  const { theme } = useTheme();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedType, setSelectedType] = useState('Daily');
  const [viewingReport, setViewingReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    setErrorMsg('');
    try {
      const res = await apiClient.get('/reports/history');
      if (res.data && Array.isArray(res.data.reports)) {
        setHistory(res.data.reports);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Could not load report history.');
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const openGenerator = (type = 'Daily') => {
    setViewingReport(null);
    setSelectedType(type);
    setIsModalOpen(true);
  };

  const openSavedReport = (report) => {
    setViewingReport(report);
    setSelectedType(report.type || 'Daily');
    setIsModalOpen(true);
  };

  const handleReportGenerated = (newReport) => {
    setHistory((prev) => [newReport, ...prev.filter((r) => r.reportId !== newReport.reportId)]);
  };

  const handleDelete = async (reportId) => {
    try {
      await apiClient.delete(`/reports/${reportId}`);
      setHistory((prev) => prev.filter((r) => r.reportId !== reportId));
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to delete report.');
    }
  };

  return (
    <View style={styles.container}>
      <PageHeading
        title="Reports"
        subtitle="Create and export machine health audits"
        actionLabel="New Report"
        actionIcon={FileText}
        actionColor={theme.primary}
        onAction={() => openGenerator('Daily')}
      />

      {/* Quick Audit Templates */}
      {REPORT_TEMPLATES.map((r) => (
        <View key={r.type} style={[styles.reportCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardType, { color: theme.primaryLight }]}>{r.type.toUpperCase()}</Text>
          </View>
          <Text style={[styles.cardTitle, { color: theme.text }]}>{r.title}</Text>
          <Text style={[styles.cardDesc, { color: theme.textSecondary }]}>{r.desc}</Text>

          <TouchableOpacity
            onPress={() => openGenerator(r.type)}
            style={[styles.exportBtn, { backgroundColor: theme.bg, borderColor: theme.border }]}
          >
            <Download size={13} color={theme.primaryLight} />
            <Text style={[styles.exportText, { color: theme.primaryLight }]}>Generate {r.type} Audit Snapshot</Text>
          </TouchableOpacity>
        </View>
      ))}

      {/* Saved Reports History */}
      <View style={[styles.historyHeader, { borderColor: theme.border }]}>
        <Text style={[styles.historyTitle, { color: theme.text }]}>Saved Audit Reports ({history.length})</Text>
        <TouchableOpacity onPress={loadHistory} style={styles.refreshBtn}>
          {loadingHistory ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : (
            <RefreshCw size={14} color={theme.primary} />
          )}
        </TouchableOpacity>
      </View>

      {!!errorMsg && (
        <Text style={styles.errorText}>{errorMsg}</Text>
      )}

      {!loadingHistory && history.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            No reports generated yet. Tap Generate above to create and save an audit snapshot to MongoDB.
          </Text>
        </View>
      ) : (
        history.map((rep) => (
          <View key={rep.reportId} style={[styles.historyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.historyTop}>
              <Text style={[styles.cardType, { color: theme.primaryLight }]}>
                {rep.reportId} • {rep.type} ({rep.downloadFormat || 'PDF'})
              </Text>
              <Text style={[styles.historyMeta, { color: theme.textSecondary }]}>
                {new Date(rep.generatedAt).toLocaleDateString()}
              </Text>
            </View>
            <Text style={[styles.historySummary, { color: theme.text }]}>
              Scope: {rep.machineId || 'ALL'} • Avg Health: {rep.summary?.averageHealthScore ?? '--'}% • Alerts: {rep.summary?.criticalIncidents ?? 0}
            </Text>
            <View style={styles.historyActions}>
              <TouchableOpacity
                onPress={() => openSavedReport(rep)}
                style={[styles.smallBtn, { backgroundColor: theme.bg, borderColor: theme.border }]}
              >
                <Eye size={12} color={theme.primaryLight} />
                <Text style={[styles.smallBtnText, { color: theme.primaryLight }]}>View</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => exportReportSnapshot(rep)}
                style={[styles.smallBtn, { backgroundColor: theme.bg, borderColor: theme.border }]}
              >
                <Share2 size={12} color="#10b981" />
                <Text style={[styles.smallBtnText, { color: '#10b981' }]}>Export</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleDelete(rep.reportId)}
                style={[styles.smallBtn, { backgroundColor: theme.bg, borderColor: theme.border }]}
              >
                <Trash2 size={12} color="#ef4444" />
                <Text style={[styles.smallBtnText, { color: '#ef4444' }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      <ReportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialType={selectedType}
        existingReport={viewingReport}
        onReportGenerated={handleReportGenerated}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12
  },
  headerCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  iconWrap: {
    padding: 8,
    borderRadius: 8
  },
  title: {
    fontSize: 15,
    fontWeight: '800'
  },
  subTitle: {
    fontSize: 11
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700'
  },
  reportCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  cardType: {
    fontSize: 10,
    fontWeight: '800'
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700'
  },
  cardDesc: {
    fontSize: 11,
    lineHeight: 15
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 4
  },
  exportText: {
    fontSize: 11,
    fontWeight: '700'
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingHorizontal: 2
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '800'
  },
  refreshBtn: {
    padding: 4
  },
  errorText: {
    color: '#ef4444',
    fontSize: 11
  },
  emptyCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1
  },
  emptyText: {
    fontSize: 11,
    lineHeight: 16
  },
  historyCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  historyMeta: {
    fontSize: 10
  },
  historySummary: {
    fontSize: 12,
    fontWeight: '600'
  },
  historyActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1
  },
  smallBtnText: {
    fontSize: 11,
    fontWeight: '700'
  }
});

export default ReportsScreen;
