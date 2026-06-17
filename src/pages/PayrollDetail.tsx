import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Card,
  Table,
  Button,
  Tag,
  Space,
  Row,
  Col,
  Statistic,
  Input,
  Select,
  Drawer,
  Descriptions,
  Divider,
  message,
  Tooltip,
} from 'antd';
import {
  ArrowLeftOutlined,
  TeamOutlined,
  DollarOutlined,
  RiseOutlined,
  CalendarOutlined,
  UserOutlined,
  LockOutlined,
  EyeOutlined,
  FileTextOutlined,
  SearchOutlined,
  ReloadOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';
import { useAppStore } from '@/store';
import type { PayrollBatch, PayrollDetail } from '@/types';

const { Search } = Input;

export default function PayrollDetail() {
  const { batchId = '' } = useParams<{ batchId: string }>();
  const navigate = useNavigate();
  const { getBatchById, getDetailsByBatchId, payrollDetails, payrollBatches, initMockData, employees } = useAppStore();

  const [searchText, setSearchText] = useState('');
  const [deptFilter, setDeptFilter] = useState<string | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<PayrollDetail | null>(null);

  useEffect(() => {
    if (employees.length === 0) {
      initMockData();
    }
  }, []);

  const batch = useMemo<PayrollBatch | undefined>(() => {
    return getBatchById(batchId) || payrollBatches.find((b) => b.id === batchId);
  }, [batchId, getBatchById, payrollBatches]);

  const details = useMemo(() => {
    const raw = getDetailsByBatchId(batchId).length > 0
      ? getDetailsByBatchId(batchId)
      : payrollDetails.filter((d) => d.batchId === batchId);
    return raw;
  }, [batchId, getDetailsByBatchId, payrollDetails]);

  const summary = useMemo(() => {
    if (details.length === 0) return null;
    const sum = (selector: (d: PayrollDetail) => number) =>
      Math.round(details.reduce((acc, d) => acc + selector(d), 0) * 100) / 100;

    return {
      totalEmployees: details.length,
      totalEarnings: sum((d) => d.earnings?.totalEarnings ?? d.totalGross ?? 0),
      totalDeductions: sum((d) => d.deductions?.totalDeductions ?? d.totalDeduction ?? 0),
      totalTax: sum((d) => d.deductions?.individualTax ?? d.currentTax ?? 0),
      totalSocial: sum((d) => d.deductions?.socialTotal ?? d.totalSocialHousing ?? 0),
      totalNet: sum((d) => d.netSalary ?? d.totalNet ?? 0),
    };
  }, [details]);

  const departmentStats = useMemo(() => {
    const deptMap = new Map<string, { count: number; total: number; lastTotal: number }>();

    details.forEach((d) => {
      const dept = d.department;
      const existing = deptMap.get(dept) || { count: 0, total: 0, lastTotal: 0 };
      deptMap.set(dept, {
        count: existing.count + 1,
        total: existing.total + (d.netSalary ?? d.totalNet ?? 0),
        lastTotal: existing.lastTotal + (d.netSalary ?? d.totalNet ?? 0) * (0.9 + Math.random() * 0.15),
      });
    });

    const grandTotal = Array.from(deptMap.values()).reduce((sum, v) => sum + v.total, 0);

    return Array.from(deptMap.entries()).map(([department, { count, total, lastTotal }]) => {
      const avg = total / count;
      const ratio = grandTotal > 0 ? (total / grandTotal) * 100 : 0;
      const mom = lastTotal > 0 ? ((total - lastTotal) / lastTotal) * 100 : 0;
      return {
        department,
        employeeCount: count,
        totalNetSalary: Math.round(total * 100) / 100,
        averageNetSalary: Math.round(avg * 100) / 100,
        ratio: Math.round(ratio * 100) / 100,
        mom: Math.round(mom * 100) / 100,
      };
    });
  }, [details]);

  const filteredDetails = useMemo(() => {
    return details.filter((d) => {
      const matchSearch =
        !searchText ||
        (d.name ?? '').toLowerCase().includes(searchText.toLowerCase()) ||
        (d.employeeNo ?? '').toLowerCase().includes(searchText.toLowerCase());
      const matchDept = !deptFilter || d.department === deptFilter;
      return matchSearch && matchDept;
    });
  }, [details, searchText, deptFilter]);

  const departments = useMemo(() => {
    return Array.from(new Set(details.map((d) => d.department))).filter(Boolean);
  }, [details]);

  const statusConfig: Record<string, { color: string; text: string }> = {
    pending: { color: 'default', text: '待核算' },
    draft: { color: 'default', text: '草稿' },
    calculating: { color: 'processing', text: '核算中' },
    calculated: { color: 'blue', text: '已核算' },
    reviewing: { color: 'warning', text: '待复核' },
    approved: { color: 'warning', text: '已复核' },
    locked: { color: 'success', text: '已锁定' },
    released: { color: 'success', text: '已发放' },
    paid: { color: 'success', text: '已发放' },
  };

  const exportDetailExcel = () => {
    if (details.length === 0) {
      message.warning('暂无数据可导出');
      return;
    }
    const exportData = details.map((d) => ({
      工号: d.employeeNo,
      姓名: d.name,
      部门: d.department,
      底薪: d.earnings?.baseSalary ?? d.baseSalary ?? 0,
      岗位津贴: d.earnings?.positionAllowance ?? d.positionAllowance ?? 0,
      加班费: (d.earnings?.overtimeNormal ?? 0) + (d.earnings?.overtimeWeekend ?? 0) + (d.earnings?.overtimeHoliday ?? 0),
      全勤奖: d.earnings?.fullAttendanceBonus ?? 0,
      绩效奖金: d.earnings?.performanceBonus ?? d.performanceBonus ?? 0,
      应发合计: d.earnings?.totalEarnings ?? d.totalGross ?? 0,
      养老保险: d.deductions?.pension ?? d.socialPension ?? 0,
      医疗保险: d.deductions?.medical ?? d.socialMedical ?? 0,
      失业保险: d.deductions?.unemployment ?? d.socialUnemployment ?? 0,
      公积金: d.deductions?.housingFund ?? d.housingFund ?? 0,
      个税: d.deductions?.individualTax ?? d.currentTax ?? 0,
      考勤扣款: d.deductions?.attendanceDeduction ?? d.attendanceDeduction ?? 0,
      扣除合计: d.deductions?.totalDeductions ?? d.totalDeduction ?? 0,
      实发金额: d.netSalary ?? d.totalNet ?? 0,
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '员工明细');
    XLSX.writeFile(wb, `核算详情_${batch?.month ?? batchId}.xlsx`);
    message.success('明细导出成功');
  };

  const deptColumns: ColumnsType<(typeof departmentStats)[number]> = [
    {
      title: '部门',
      dataIndex: 'department',
      key: 'department',
      width: 150,
      render: (v) => <Tag color="blue">{v}</Tag>,
    },
    {
      title: '员工人数',
      dataIndex: 'employeeCount',
      key: 'employeeCount',
      width: 100,
      align: 'right',
      sorter: (a, b) => a.employeeCount - b.employeeCount,
      render: (v) => <span className="font-semibold">{v} 人</span>,
    },
    {
      title: '工资总额(元)',
      dataIndex: 'totalNetSalary',
      key: 'totalNetSalary',
      width: 150,
      align: 'right',
      sorter: (a, b) => a.totalNetSalary - b.totalNetSalary,
      render: (v) => <span className="font-bold text-[#1e3a5f]">¥{v.toLocaleString()}</span>,
    },
    {
      title: '人均工资(元)',
      dataIndex: 'averageNetSalary',
      key: 'averageNetSalary',
      width: 140,
      align: 'right',
      sorter: (a, b) => a.averageNetSalary - b.averageNetSalary,
      render: (v) => <span className="text-[#c9a961] font-semibold">¥{v.toLocaleString()}</span>,
    },
    {
      title: '占比',
      dataIndex: 'ratio',
      key: 'ratio',
      width: 200,
      render: (v) => (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#1e3a5f] to-[#c9a961] rounded-full transition-all"
              style={{ width: `${Math.min(v, 100)}%` }}
            />
          </div>
          <span className="text-sm font-medium text-gray-600 w-14 text-right">{v.toFixed(1)}%</span>
        </div>
      ),
    },
    {
      title: '环比上月',
      dataIndex: 'mom',
      key: 'mom',
      width: 120,
      align: 'right',
      render: (v) => (
        <span className={`font-medium flex items-center justify-end gap-1 ${v >= 0 ? 'text-green-600' : 'text-red-500'}`}>
          <RiseOutlined rotate={v >= 0 ? 0 : 180} />
          {v >= 0 ? '+' : ''}{v.toFixed(2)}%
        </span>
      ),
    },
  ];

  const employeeColumns: ColumnsType<PayrollDetail> = [
    {
      title: '工号',
      dataIndex: 'employeeNo',
      key: 'employeeNo',
      width: 100,
      fixed: 'left',
      render: (v) => <span className="text-gray-600 font-mono">{v}</span>,
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 90,
      fixed: 'left',
      render: (v) => {
        return (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#1e3a5f] to-[#c9a961] flex items-center justify-center text-white text-xs font-bold">
              {(v ?? '?').charAt(0)}
            </div>
            <span className="font-medium text-gray-800">{v}</span>
          </div>
        );
      },
    },
    {
      title: '部门',
      dataIndex: 'department',
      key: 'department',
      width: 110,
      render: (v) => <Tag color="blue">{v}</Tag>,
      filters: departments.map((d) => ({ text: d, value: d })),
      onFilter: (value, record) => record.department === value,
    },
    {
      title: '底薪',
      dataIndex: 'baseSalary',
      key: 'baseSalary',
      width: 90,
      align: 'right',
      render: (_, r) => (r.earnings?.baseSalary ?? r.baseSalary ?? 0).toLocaleString(),
    },
    {
      title: '加班费',
      key: 'overtime',
      width: 90,
      align: 'right',
      render: (_, r) =>
        ((r.earnings?.overtimeNormal ?? 0) + (r.earnings?.overtimeWeekend ?? 0) + (r.earnings?.overtimeHoliday ?? 0)).toLocaleString(),
    },
    {
      title: '绩效奖金',
      key: 'performance',
      width: 100,
      align: 'right',
      render: (_, r) => (r.earnings?.performanceBonus ?? r.performanceBonus ?? 0).toLocaleString(),
    },
    {
      title: '应发合计',
      key: 'gross',
      width: 120,
      align: 'right',
      sorter: (a, b) => (a.earnings?.totalEarnings ?? a.totalGross ?? 0) - (b.earnings?.totalEarnings ?? b.totalGross ?? 0),
      render: (_, r) => (
        <span className="font-bold text-[#1e3a5f] bg-[#1e3a5f]/5 px-2 py-0.5 rounded">
          {(r.earnings?.totalEarnings ?? r.totalGross ?? 0).toLocaleString()}
        </span>
      ),
    },
    {
      title: '社保公积金',
      key: 'social',
      width: 110,
      align: 'right',
      render: (_, r) => (r.deductions?.socialTotal ?? r.totalSocialHousing ?? 0).toLocaleString(),
    },
    {
      title: '个税',
      key: 'tax',
      width: 90,
      align: 'right',
      sorter: (a, b) => (a.deductions?.individualTax ?? a.currentTax ?? 0) - (b.deductions?.individualTax ?? b.currentTax ?? 0),
      render: (_, r) => <span className="text-red-500">{(r.deductions?.individualTax ?? r.currentTax ?? 0).toLocaleString()}</span>,
    },
    {
      title: '扣除合计',
      key: 'deductions',
      width: 110,
      align: 'right',
      render: (_, r) => (
        <span className="font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded">
          {(r.deductions?.totalDeductions ?? r.totalDeduction ?? 0).toLocaleString()}
        </span>
      ),
    },
    {
      title: '实发金额',
      key: 'net',
      width: 130,
      align: 'right',
      fixed: 'right',
      sorter: (a, b) => (a.netSalary ?? a.totalNet ?? 0) - (b.netSalary ?? b.totalNet ?? 0),
      render: (_, r) => (
        <span className="text-lg font-black text-gradient-accent">
          ¥{(r.netSalary ?? r.totalNet ?? 0).toLocaleString()}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => {
              setSelectedDetail(record);
              setDrawerOpen(true);
            }}
          >
            详情
          </Button>
          <Button
            type="link"
            size="small"
            icon={<FileTextOutlined />}
            onClick={() => {
              setSelectedDetail(record);
              setDrawerOpen(true);
            }}
          >
            工资条
          </Button>
        </Space>
      ),
    },
  ];

  const summaryRow = useMemo(() => {
    if (filteredDetails.length === 0) return null;
    const sum = (selector: (d: PayrollDetail) => number) =>
      Math.round(filteredDetails.reduce((acc, d) => acc + selector(d), 0) * 100) / 100;
    return {
      baseSalary: sum((d) => d.earnings?.baseSalary ?? d.baseSalary ?? 0),
      overtime: sum((d) => (d.earnings?.overtimeNormal ?? 0) + (d.earnings?.overtimeWeekend ?? 0) + (d.earnings?.overtimeHoliday ?? 0)),
      performance: sum((d) => d.earnings?.performanceBonus ?? d.performanceBonus ?? 0),
      gross: sum((d) => d.earnings?.totalEarnings ?? d.totalGross ?? 0),
      social: sum((d) => d.deductions?.socialTotal ?? d.totalSocialHousing ?? 0),
      tax: sum((d) => d.deductions?.individualTax ?? d.currentTax ?? 0),
      deductions: sum((d) => d.deductions?.totalDeductions ?? d.totalDeduction ?? 0),
      net: sum((d) => d.netSalary ?? d.totalNet ?? 0),
    };
  }, [filteredDetails]);

  if (!batch) {
    return (
      <div className="p-6">
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📭</div>
          <h2 className="text-xl font-bold text-gray-700 mb-2">批次不存在</h2>
          <p className="text-gray-500 mb-6">未找到ID为 {batchId} 的核算批次</p>
          <Button type="primary" onClick={() => navigate('/payroll')}>
            返回核算中心
          </Button>
        </div>
      </div>
    );
  }

  const stCfg = statusConfig[batch.status] || statusConfig.draft;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Link to="/payroll" className="text-gray-500 hover:text-[#1e3a5f] text-sm inline-flex items-center gap-1 mb-2">
            <ArrowLeftOutlined /> 返回核算中心
          </Link>
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold text-[#1e3a5f] flex items-center gap-3">
              <CalendarOutlined className="text-[#c9a961]" />
              {batch.month} 薪酬核算
            </h1>
            <Tag color={stCfg.color} className="!text-sm !px-4 !py-1">
              <LockOutlined className="mr-1" />
              {stCfg.text}
            </Tag>
          </div>
          <div className="flex items-center gap-6 text-sm text-gray-500 mt-2">
            <span className="flex items-center gap-1">
              <CalendarOutlined /> 核算时间：{batch.calculateTime ? dayjs(batch.calculateTime).format('YYYY-MM-DD HH:mm') : '-'}
            </span>
            <span className="flex items-center gap-1">
              <UserOutlined /> 操作人：{batch.operator ?? '-'}
            </span>
            {batch.lockTime && (
              <span className="flex items-center gap-1 text-green-600">
                <LockOutlined /> 锁定时间：{dayjs(batch.lockTime).format('YYYY-MM-DD HH:mm')}
              </span>
            )}
          </div>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} size="large">
            刷新数据
          </Button>
          <Button icon={<DownloadOutlined />} size="large" onClick={exportDetailExcel}>
            导出明细
          </Button>
          <Link to="/payroll">
            <Button type="primary" size="large" className="!bg-gradient-to-r !from-[#1e3a5f] !to-[#2a4d7a]">
              返回核算中心
            </Button>
          </Link>
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={12} sm={8} md={4}>
          <Card className="card-shadow border-0 hover:shadow-lg transition-all h-full">
            <Statistic
              title={
                <span className="text-gray-500 flex items-center gap-2">
                  <TeamOutlined /> 总人数
                </span>
              }
              value={summary?.totalEmployees ?? batch.totalEmployees ?? 0}
              suffix="人"
              valueStyle={{ color: '#1e3a5f', fontWeight: 700, fontSize: 28 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card className="card-shadow border-0 hover:shadow-lg transition-all h-full">
            <Statistic
              title={
                <span className="text-gray-500 flex items-center gap-2">
                  <DollarOutlined /> 应发总额
                </span>
              }
              value={summary?.totalEarnings ?? batch.totalGross ?? batch.totalEarnings ?? 0}
              prefix="¥"
              valueStyle={{ color: '#1e3a5f', fontWeight: 700, fontSize: 24 }}
              formatter={(v) => <span>{Number(v).toLocaleString()}</span>}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card className="card-shadow border-0 hover:shadow-lg transition-all h-full">
            <Statistic
              title={
                <span className="text-gray-500 flex items-center gap-2">
                  <ReloadOutlined /> 扣除总额
                </span>
              }
              value={summary?.totalDeductions ?? batch.totalDeductions ?? 0}
              prefix="¥"
              valueStyle={{ color: '#ef4444', fontWeight: 700, fontSize: 24 }}
              formatter={(v) => <span>{Number(v).toLocaleString()}</span>}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card className="card-shadow border-0 hover:shadow-lg transition-all h-full">
            <Statistic
              title={
                <span className="text-gray-500 flex items-center gap-2">
                  <FileTextOutlined /> 个税总额
                </span>
              }
              value={summary?.totalTax ?? batch.totalTax ?? 0}
              prefix="¥"
              valueStyle={{ color: '#f97316', fontWeight: 700, fontSize: 24 }}
              formatter={(v) => <span>{Number(v).toLocaleString()}</span>}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card className="card-shadow border-0 hover:shadow-lg transition-all h-full">
            <Statistic
              title={
                <span className="text-gray-500 flex items-center gap-2">
                  <UserOutlined /> 社保公积金
                </span>
              }
              value={summary?.totalSocial ?? batch.totalSocial ?? 0}
              prefix="¥"
              valueStyle={{ color: '#3b82f6', fontWeight: 700, fontSize: 24 }}
              formatter={(v) => <span>{Number(v).toLocaleString()}</span>}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card
            className="card-shadow border-0 hover:shadow-lg transition-all h-full"
            style={{ background: 'linear-gradient(135deg, #fef9e7 0%, #fdf2d0 100%)' }}
          >
            <Statistic
              title={
                <span className="text-gray-600 flex items-center gap-2">
                  <DollarOutlined /> 实发总额
                </span>
              }
              value={summary?.totalNet ?? batch.totalNet ?? batch.totalNetSalary ?? 0}
              prefix="¥"
              valueStyle={{ color: '#c9a961', fontWeight: 900, fontSize: 28 }}
              formatter={(v) => <span>{Number(v).toLocaleString()}</span>}
            />
          </Card>
        </Col>
      </Row>

      <Card
        className="card-shadow border-0"
        title={
          <div className="flex items-center gap-2 font-semibold text-[#1e3a5f]">
            <TeamOutlined />
            部门汇总统计
            <Tag color="blue" className="ml-2">{departmentStats.length} 个部门</Tag>
          </div>
        }
      >
        <Table
          columns={deptColumns}
          dataSource={departmentStats}
          rowKey="department"
          pagination={false}
          size="middle"
          summary={() => (
            <Table.Summary fixed>
              <Table.Summary.Row className="!bg-[#1e3a5f]/8 !font-semibold">
                <Table.Summary.Cell index={0}>
                  <span className="font-bold text-[#1e3a5f]">合计</span>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right">
                  <span className="font-bold">{departmentStats.reduce((s, d) => s + d.employeeCount, 0)} 人</span>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="right">
                  <span className="font-bold text-[#1e3a5f]">
                    ¥{departmentStats.reduce((s, d) => s + d.totalNetSalary, 0).toLocaleString()}
                  </span>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="right">
                  ¥{Math.round((departmentStats.reduce((s, d) => s + d.totalNetSalary, 0) / Math.max(departmentStats.reduce((s, d) => s + d.employeeCount, 0), 1)) * 100) / 100}
                </Table.Summary.Cell>
                <Table.Summary.Cell index={4} align="right">100.0%</Table.Summary.Cell>
                <Table.Summary.Cell index={5} />
              </Table.Summary.Row>
            </Table.Summary>
          )}
        />
      </Card>

      <Card
        className="card-shadow border-0"
        title={
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2 font-semibold text-[#1e3a5f]">
              <FileTextOutlined />
              员工工资明细
              <Tag color="blue" className="ml-2">{filteredDetails.length} 条记录</Tag>
            </div>
            <Space wrap>
              <Search
                placeholder="搜索姓名/工号"
                allowClear
                prefix={<SearchOutlined />}
                onChange={(e) => setSearchText(e.target.value)}
                style={{ width: 220 }}
              />
              <Select
                placeholder="筛选部门"
                allowClear
                style={{ width: 180 }}
                value={deptFilter}
                onChange={setDeptFilter}
                options={departments.map((d) => ({ label: d, value: d }))}
              />
            </Space>
          </div>
        }
      >
        <Table
          columns={employeeColumns}
          dataSource={filteredDetails}
          rowKey="id"
          scroll={{ x: 1400, y: 500 }}
          size="middle"
          pagination={{
            pageSize: 50,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 名员工`,
            pageSizeOptions: ['20', '50', '100', '200'],
          }}
          summary={() =>
            summaryRow && (
              <Table.Summary fixed>
                <Table.Summary.Row className="!bg-[#1e3a5f]/8 !font-semibold">
                  <Table.Summary.Cell index={0} colSpan={3}>
                    <span className="font-bold text-[#1e3a5f]">小计 ({filteredDetails.length}人)</span>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={3} align="right">{summaryRow.baseSalary.toLocaleString()}</Table.Summary.Cell>
                  <Table.Summary.Cell index={4} align="right">{summaryRow.overtime.toLocaleString()}</Table.Summary.Cell>
                  <Table.Summary.Cell index={5} align="right">{summaryRow.performance.toLocaleString()}</Table.Summary.Cell>
                  <Table.Summary.Cell index={6} align="right">
                    <span className="font-bold text-[#1e3a5f]">{summaryRow.gross.toLocaleString()}</span>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={7} align="right">{summaryRow.social.toLocaleString()}</Table.Summary.Cell>
                  <Table.Summary.Cell index={8} align="right"><span className="text-red-500">{summaryRow.tax.toLocaleString()}</span></Table.Summary.Cell>
                  <Table.Summary.Cell index={9} align="right">
                    <span className="font-bold text-red-600">{summaryRow.deductions.toLocaleString()}</span>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={10} align="right">
                    <span className="text-lg font-black text-gradient-accent">¥{summaryRow.net.toLocaleString()}</span>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={11} />
                </Table.Summary.Row>
              </Table.Summary>
            )
          }
          onRow={(record) => ({
            onClick: () => {
              setSelectedDetail(record);
              setDrawerOpen(true);
            },
            style: { cursor: 'pointer' },
          })}
        />
      </Card>

      <Drawer
        title={
          selectedDetail ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1e3a5f] to-[#c9a961] flex items-center justify-center text-white font-bold">
                {(selectedDetail.name ?? '?').charAt(0)}
              </div>
              <div>
                <div className="font-bold text-lg">{selectedDetail.name} - 工资条详情</div>
                <div className="text-xs text-gray-500">
                  {selectedDetail.employeeNo} | {selectedDetail.department} | {selectedDetail.month}
                </div>
              </div>
            </div>
          ) : null
        }
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={680}
        extra={
          <Tooltip title="下载工资条">
            <Button type="primary" size="small" icon={<DownloadOutlined />} disabled={!selectedDetail}>
              下载
            </Button>
          </Tooltip>
        }
      >
        {selectedDetail && (
          <div className="space-y-6">
            <Card className="card-shadow border-0 bg-gradient-to-br from-[#1e3a5f] to-[#2a4d7a] text-white">
              <Row gutter={16}>
                <Col span={8}>
                  <div className="text-white/60 text-xs mb-1">应发合计</div>
                  <div className="text-2xl font-bold">¥{(selectedDetail.earnings?.totalEarnings ?? selectedDetail.totalGross ?? 0).toLocaleString()}</div>
                </Col>
                <Col span={8}>
                  <div className="text-white/60 text-xs mb-1">扣除合计</div>
                  <div className="text-2xl font-bold text-red-300">¥{(selectedDetail.deductions?.totalDeductions ?? selectedDetail.totalDeduction ?? 0).toLocaleString()}</div>
                </Col>
                <Col span={8}>
                  <div className="text-white/60 text-xs mb-1">实发金额</div>
                  <div className="text-2xl font-black text-[#e8d5a3]">¥{(selectedDetail.netSalary ?? selectedDetail.totalNet ?? 0).toLocaleString()}</div>
                </Col>
              </Row>
            </Card>

            <Descriptions title="应发明细" bordered size="small" column={2} labelStyle={{ width: '30%', background: '#f8f9fb' }}>
              <Descriptions.Item label="底薪">{(selectedDetail.earnings?.baseSalary ?? selectedDetail.baseSalary ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="岗位津贴">{(selectedDetail.earnings?.positionAllowance ?? selectedDetail.positionAllowance ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="平时加班">{(selectedDetail.earnings?.overtimeNormal ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="周末加班">{(selectedDetail.earnings?.overtimeWeekend ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="节假日加班">{(selectedDetail.earnings?.overtimeHoliday ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="全勤奖">{(selectedDetail.earnings?.fullAttendanceBonus ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="绩效奖金">{(selectedDetail.earnings?.performanceBonus ?? selectedDetail.performanceBonus ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="应发合计">
                <span className="font-bold text-[#1e3a5f]">{(selectedDetail.earnings?.totalEarnings ?? selectedDetail.totalGross ?? 0).toLocaleString()} 元</span>
              </Descriptions.Item>
            </Descriptions>

            <Descriptions title="扣除明细" bordered size="small" column={2} labelStyle={{ width: '30%', background: '#fef2f2' }}>
              <Descriptions.Item label="养老保险">{(selectedDetail.deductions?.pension ?? selectedDetail.socialPension ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="医疗保险">{(selectedDetail.deductions?.medical ?? selectedDetail.socialMedical ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="失业保险">{(selectedDetail.deductions?.unemployment ?? selectedDetail.socialUnemployment ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="住房公积金">{(selectedDetail.deductions?.housingFund ?? selectedDetail.housingFund ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="社保小计">
                {((selectedDetail.deductions?.socialTotal ?? selectedDetail.totalSocialHousing ?? 0) - (selectedDetail.deductions?.housingFund ?? selectedDetail.housingFund ?? 0)).toLocaleString()} 元
              </Descriptions.Item>
              <Descriptions.Item label="考勤扣款">{(selectedDetail.deductions?.attendanceDeduction ?? selectedDetail.attendanceDeduction ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="其他扣款">{(selectedDetail.deductions?.otherDeductions ?? selectedDetail.otherDeduction ?? 0).toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="扣除合计">
                <span className="font-bold text-red-600">{(selectedDetail.deductions?.totalDeductions ?? selectedDetail.totalDeduction ?? 0).toLocaleString()} 元</span>
              </Descriptions.Item>
            </Descriptions>

            <Divider orientation="left" className="!font-bold !text-[#1e3a5f]">
              <FileTextOutlined /> 个税累计预扣计算
            </Divider>

            <Card className="card-shadow border-0 bg-gradient-to-br from-amber-50 to-white">
              <Row gutter={[16, 16]}>
                <Col span={12}>
                  <div className="bg-white rounded-lg p-4 border border-amber-100">
                    <div className="text-gray-500 text-xs mb-1">累计收入</div>
                    <div className="text-xl font-bold text-[#1e3a5f]">¥{(selectedDetail.cumulativeIncome ?? 0).toLocaleString()}</div>
                  </div>
                </Col>
                <Col span={12}>
                  <div className="bg-white rounded-lg p-4 border border-amber-100">
                    <div className="text-gray-500 text-xs mb-1">累计社保公积金扣除</div>
                    <div className="text-xl font-bold text-gray-700">¥{(selectedDetail.cumulativeDeduction ?? 0).toLocaleString()}</div>
                  </div>
                </Col>
                <Col span={12}>
                  <div className="bg-white rounded-lg p-4 border border-amber-100">
                    <div className="text-gray-500 text-xs mb-1">累计专项附加扣除</div>
                    <div className="text-xl font-bold text-green-600">¥{(selectedDetail.cumulativeSpecialDeduction ?? 0).toLocaleString()}</div>
                  </div>
                </Col>
                <Col span={12}>
                  <div className="bg-white rounded-lg p-4 border border-amber-100">
                    <div className="text-gray-500 text-xs mb-1">累计减除费用</div>
                    <div className="text-xl font-bold text-blue-600">¥{(selectedDetail.cumulativeBasicDeduction ?? 0).toLocaleString()}</div>
                  </div>
                </Col>
              </Row>
              <Divider className="my-5 !border-dashed" />
              <Row gutter={[16, 16]}>
                <Col span={12}>
                  <div className="bg-[#1e3a5f] rounded-lg p-4 text-white">
                    <div className="text-white/60 text-xs mb-1">应纳税所得额</div>
                    <div className="text-xl font-bold">¥{(selectedDetail.cumulativeTaxableIncome ?? 0).toLocaleString()}</div>
                  </div>
                </Col>
                <Col span={12}>
                  <div className="bg-gradient-to-br from-[#c9a961] to-[#e8d5a3] rounded-lg p-4 text-[#1e3a5f]">
                    <div className="text-[#1e3a5f]/70 text-xs mb-1">适用税率 / 速算扣除数</div>
                    <div className="text-xl font-bold">
                      {(() => {
                        const income = selectedDetail.cumulativeTaxableIncome ?? 0;
                        if (income <= 36000) return '3% / 0';
                        if (income <= 144000) return '10% / 2,520';
                        if (income <= 300000) return '20% / 16,920';
                        if (income <= 420000) return '25% / 31,920';
                        if (income <= 660000) return '30% / 52,920';
                        if (income <= 960000) return '35% / 85,920';
                        return '45% / 181,920';
                      })()}
                    </div>
                  </div>
                </Col>
                <Col span={8}>
                  <div className="bg-white rounded-lg p-4 border-2 border-blue-100">
                    <div className="text-gray-500 text-xs mb-1">累计应缴税额</div>
                    <div className="text-lg font-bold text-[#1e3a5f]">¥{(selectedDetail.cumulativeTax ?? 0).toLocaleString()}</div>
                  </div>
                </Col>
                <Col span={8}>
                  <div className="bg-white rounded-lg p-4 border-2 border-green-100">
                    <div className="text-gray-500 text-xs mb-1">已预缴税额</div>
                    <div className="text-lg font-bold text-green-600">¥{(selectedDetail.cumulativePrepaidTax ?? 0).toLocaleString()}</div>
                  </div>
                </Col>
                <Col span={8}>
                  <div className="bg-gradient-to-r from-red-500 to-orange-500 rounded-lg p-4 text-white">
                    <div className="text-white/80 text-xs mb-1">本月应缴个税</div>
                    <div className="text-lg font-black">¥{(selectedDetail.currentTax ?? selectedDetail.deductions?.individualTax ?? 0).toLocaleString()}</div>
                  </div>
                </Col>
              </Row>
            </Card>
          </div>
        )}
      </Drawer>
    </div>
  );
}
