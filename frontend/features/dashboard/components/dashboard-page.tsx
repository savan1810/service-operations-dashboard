'use client';

import { ApiOutlined, DashboardOutlined, DollarOutlined, SearchOutlined, WarningOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Card, Col, DatePicker, Input, Row, Select, Spin, Statistic, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fetchJson } from '../../../lib/api';
import type { Dashboard } from '../types';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const DEFAULT_DATE_RANGE = { startDate: '2026-10-01', endDate: '2026-10-30' };
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

type Performance = Dashboard['performance'][number];

const columns: ColumnsType<Performance> = [
  { title: 'Service', dataIndex: 'service', key: 'service', render: (value: string) => <Text strong>{value}</Text> },
  { title: 'Requests', dataIndex: 'requests', key: 'requests', render: (value: number) => compact.format(value) },
  { title: 'Weighted errors', dataIndex: 'errorRate', key: 'errorRate', render: (value: number) => `${value.toFixed(2)}%` },
  { title: 'Avg. daily p95', dataIndex: 'averageDailyP95Ms', key: 'averageDailyP95Ms', render: (value: number | null) => value === null ? 'N/A' : `${value.toFixed(0)} ms` },
  { title: 'Validated cost', dataIndex: 'validatedCost', key: 'validatedCost', render: (value: number) => currency.format(value) },
];

export default function DashboardPage() {
  const [service, setService] = useState('');
  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState(DEFAULT_DATE_RANGE);
  const queryString = useMemo(() => {
    const parameters = new URLSearchParams(dateRange);
    if (service) parameters.set('service', service);
    if (search) parameters.set('search', search);
    return parameters.toString();
  }, [dateRange, search, service]);

  const servicesQuery = useQuery({ queryKey: ['services'], queryFn: () => fetchJson<string[]>('/services') });
  const dashboardQuery = useQuery({ queryKey: ['dashboard', queryString], queryFn: () => fetchJson<Dashboard>(`/dashboard?${queryString}`) });
  const data = dashboardQuery.data;
  const chartData = useMemo(() => (data?.trends ?? []).map((row) => ({
    ...row,
    date: row.date.slice(5),
    errorRate: row.requests ? Number(((row.errors / row.requests) * 100).toFixed(2)) : 0,
  })), [data?.trends]);

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div>
          <div className="brand"><span className="brand-icon"><DashboardOutlined /></span><span className="brand-name">ServicePulse</span></div>
          <div className="page-heading"><div className="eyebrow">SERVICE ANALYTICS</div><Title level={1}>Operations overview</Title><p>Keep an eye on service health, traffic, and infrastructure costs.</p></div>
        </div>
        <div className="period-label"><span>REPORTING PERIOD</span><strong>{dayjs(dateRange.startDate).format('MMM D, YYYY')} – {dayjs(dateRange.endDate).format('MMM D, YYYY')}</strong></div>
      </header>

      <Card className="filter-card dashboard-card" aria-label="Dashboard filters" bordered={false}>
        <div className="section-heading"><div><h2>Filter your data</h2><p>Choose a service or date range to update the dashboard.</p></div></div>
        <Row gutter={[16, 16]} align="bottom">
          <Col xs={24} md={6}><label className="filter-label" htmlFor="service">Service</label><Select id="service" size="large" className="w-full" value={service} onChange={setService} options={[{ value: '', label: 'All services' }, ...(servicesQuery.data ?? []).map((name) => ({ value: name, label: name }))]} /></Col>
          <Col xs={24} md={7}><label className="filter-label" htmlFor="search">Search services</label><Input id="search" size="large" prefix={<SearchOutlined className="text-slate-400" />} placeholder="Search by name" value={search} onChange={(event) => setSearch(event.target.value)} /></Col>
          <Col xs={24} md={11}><span className="filter-label" id="date-range-label">Date range</span><RangePicker aria-labelledby="date-range-label" size="large" className="w-full" allowClear={false} format="MMM D, YYYY" value={[dayjs(dateRange.startDate), dayjs(dateRange.endDate)]} onChange={(dates) => { if (dates?.[0] && dates[1]) setDateRange({ startDate: dates[0].format('YYYY-MM-DD'), endDate: dates[1].format('YYYY-MM-DD') }); }} /></Col>
        </Row>
      </Card>

      {dashboardQuery.isLoading && <div className="py-20 text-center"><Spin tip="Loading dashboard" size="large"><div className="h-8" /></Spin></div>}
      {dashboardQuery.isError && <Alert type="error" showIcon message="The API is unavailable" description="Check that the API is running and try again." />}
      {data && <>
        <div className="content-heading"><div><div className="eyebrow">AT A GLANCE</div><h2>Performance snapshot</h2></div><Text type="secondary">Based on the selected filters</Text></div>
        <Row gutter={[16, 16]} className="metrics-row">
          <Col xs={24} md={8}><Card className="dashboard-card metric-card metric-requests" bordered={false}><div className="metric-icon metric-indigo"><ApiOutlined /></div><Statistic title="Total requests" value={compact.format(data.summary.requests)} /><div className="metric-caption">Validated records in this period</div></Card></Col>
          <Col xs={24} md={8}><Card className="dashboard-card metric-card metric-errors" bordered={false}><div className="metric-icon metric-rose"><WarningOutlined /></div><Statistic title="Weighted error rate" value={data.summary.errorRate} precision={2} suffix="%" /><div className="metric-caption">{compact.format(data.summary.errors)} errors across all requests</div></Card></Col>
          <Col xs={24} md={8}><Card className="dashboard-card metric-card metric-cost" bordered={false}><div className="metric-icon metric-green"><DollarOutlined /></div><Statistic title="Validated cost" value={currency.format(data.summary.validatedCost)} /><div className="metric-caption">Negative cost excluded pending review</div></Card></Col>
        </Row>
        {data.alerts.length > 0 && <Alert className="dashboard-alert" type="warning" showIcon title="Needs attention · latest 7 days vs. prior 7 days" description={data.alerts.map((alert) => <p key={alert.service}><strong>{alert.service}</strong>: {alert.message} Error rate {alert.errorRateChange.toFixed(0)}%; average daily p95 {alert.latencyChange.toFixed(0)}%.</p>)} />}
        <Card className="dashboard-card chart-card" bordered={false}>
          <div className="section-heading"><div><div className="eyebrow">TRENDS</div><h2>Daily service trend</h2><p>P95 values are daily observations, not a global p95.</p></div></div>
          <div className="chart-area"><ResponsiveContainer><LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}><CartesianGrid stroke="#edf0f6" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: '#8b95a7', fontSize: 11 }} minTickGap={20} /><YAxis yAxisId="left" tickLine={false} axisLine={false} tick={{ fill: '#8b95a7', fontSize: 11 }} /><YAxis yAxisId="right" orientation="right" unit="%" tickLine={false} axisLine={false} tick={{ fill: '#8b95a7', fontSize: 11 }} /><Tooltip /><Legend iconType="circle" /><Line yAxisId="left" dataKey="p95Ms" name="Daily p95 (ms)" stroke="#5856d6" strokeWidth={2} dot={false} connectNulls /><Line yAxisId="right" dataKey="errorRate" name="Error rate (%)" stroke="#e76f84" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div>
        </Card>
        <Card className="dashboard-card table-card" bordered={false}>
          <div className="section-heading"><div><div className="eyebrow">BREAKDOWN</div><h2>Service performance</h2><p>Average daily p95; missing values remain unavailable.</p></div><Tag>{data.performance.length} services</Tag></div>
          <Table columns={columns} dataSource={data.performance} rowKey="service" pagination={false} scroll={{ x: 720 }} />
        </Card>
        <footer className="coverage-note">Coverage note: {data.exclusions.quarantinedConflict}; {data.exclusions.missingExpectedRecord}; negative cost excluded from validated totals.</footer>
      </>}
    </main>
  );
}
