import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Button,
  Tag,
  Space,
  Row,
  Col,
  Statistic,
  Input,
  Select,
  DatePicker,
  Modal,
  Form,
  message,
  Tooltip,
  Empty,
} from 'antd';
import {
  EyeOutlined,
  CheckCircleOutlined,
  QuestionCircleOutlined,
  FileTextOutlined,
  TeamOutlined,
  PercentageOutlined,
  DollarOutlined,
  ClockCircleOutlined,
  SearchOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { useAppStore } from '@/store';
import type { Payslip, PayrollDetail, UserRole } from '@/types';

const { RangePicker } = DatePicker;
const { TextArea } = Input;

interface PayslipWithDetail extends Payslip {
  payrollDetail?: PayrollDetail;
  employeeName?: string;
  department?: string;
}

const STATUS_CONFIG: Record<Payslip['status'], { color: string; text: string; bgColor: string }> = {
  unread: { color: 'default', text: '未读', bgColor: '#f3f4f6' },
  read: { color: 'blue', text: '已读', bgColor: '#eff6ff' },
  questioned: { color: 'orange', text: '有疑问', bgColor: '#fff7ed' },
  replied: { color: 'cyan', text: '已回复', bgColor: '#ecfeff' },
  confirmed: { color: 'green', text: '已确认', bgColor: '#f0fdf4' },
};

export default function PayslipList() {
  const navigate = useNavigate();
  const {
    user,
    currentUser,
    initMockData,
    getMyPayslips,
    getAllPayslips,
    payrollDetails,
    employees,
    payslips,
    addPayslipQuestion,
  } = useAppStore();

  const activeUser = currentUser || user;
  const userRole: UserRole = (activeUser?.role as UserRole) || 'employee';
  const isHR = userRole === 'hr' || userRole === 'admin' || userRole === 'finance';

  const [searchText, setSearchText] = useState('');
  const [deptFilter, setDeptFilter] = useState<string | undefined>();
  const [statusFilter, setStatusFilter] = useState<Payslip['status'] | undefined>();
  const [monthRange, setMonthRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [currentPayslip, setCurrentPayslip] = useState<Payslip | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    initMockData();
  }, [initMockData]);

  const departments = useMemo(() => {
    const deptSet = new Set<string>();
    employees.forEach((e) => {
      if (e.department) deptSet.add(e.department);
    });
    payrollDetails.forEach((d) => {
      if (d.department) deptSet.add(d.department);
    });
    return Array.from(deptSet).filter(Boolean);
  }, [employees, payrollDetails]);

  const allPayslipsWithDetail = useMemo<PayslipWithDetail[]>(() => {
    const rawList = isHR ? getAllPayslips() : getMyPayslips();
    return rawList
      .map((p) => {
        const detail = payrollDetails.find((pd) => pd.id === p.payrollDetailId);
        const emp = employees.find(
          (e) => e.id === p.employeeId || e.employeeNo === p.employeeNo
        );
        return {
          ...p,
          payrollDetail: detail,
          employeeName: detail?.name || detail?.employeeName || emp?.name,
          department: detail?.department || emp?.department,
        };
      })
      .sort((a, b) => (a.month < b.month ? 1 : -1));
  }, [isHR, getAllPayslips, getMyPayslips, payrollDetails, employees]);

  const filteredPayslips = useMemo(() => {
    return allPayslipsWithDetail.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (monthRange && monthRange[0] && monthRange[1]) {
        const pMonth = dayjs(p.month);
        if (pMonth.isBefore(monthRange[0], 'month') || pMonth.isAfter(monthRange[1], 'month')) {
          return false;
        }
      }
      if (isHR && deptFilter && p.department !== deptFilter) return false;
      if (isHR && searchText) {
        const search = searchText.toLowerCase();
        const matchName = (p.employeeName || '').toLowerCase().includes(search);
        const matchNo = (p.employeeNo || '').toLowerCase().includes(search);
        if (!matchName && !matchNo) return false;
      }
      return true;
    });
  }, [allPayslipsWithDetail, statusFilter, monthRange, deptFilter, searchText, isHR]);

  const statistics = useMemo(() => {
    const list = filteredPayslips;
    const total = list.length;
    const confirmed = list.filter((p) => p.status === 'confirmed').length;
    const pending = list.filter((p) => p.status !== 'confirmed').length;
    const confirmRate = total > 0 ? Math.round((confirmed / total) * 10000) / 100 : 0;
    const avgNet =
      total > 0
        ? Math.round(
            (list.reduce((sum, p) => {
              const net =
                p.payrollDetail?.netSalary ??
                p.payrollDetail?.totalNet ??
                0;
              return sum + net;
            }, 0) /
              total) *
              100
          ) / 100
        : 0;
    return { total, confirmRate, avgNet, pending };
  }, [filteredPayslips]);

  const getGrossAmount = (p: PayslipWithDetail) => {
    return (
      p.payrollDetail?.earnings?.totalEarnings ??
      p.payrollDetail?.totalGross ??
      0
    );
  };

  const getDeductionAmount = (p: PayslipWithDetail) => {
    return (
      p.payrollDetail?.deductions?.totalDeductions ??
      p.payrollDetail?.totalDeduction ??
      0
    );
  };

  const getNetAmount = (p: PayslipWithDetail) => {
    return p.payrollDetail?.netSalary ?? p.payrollDetail?.totalNet ?? 0;
  };

  const handleViewDetail = (p: PayslipWithDetail) => {
    navigate(`/payslip/${p.id}`);
  };

  const handleOpenQuestion = (p: Payslip) => {
    setCurrentPayslip(p);
    form.resetFields();
    setQuestionModalOpen(true);
  };

  const handleSubmitQuestion = async () => {
    try {
      const values = await form.validateFields();
      if (currentPayslip) {
        addPayslipQuestion(currentPayslip.id, values.question);
        message.success('疑问已提交，HR会尽快回复');
        setQuestionModalOpen(false);
      }
    } catch {
      // 校验失败
    }
  };

  const formatAmount = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#1e3a5f] flex items-center gap-3 mb-2">
            <FileTextOutlined className="text-[#c9a961]" />
            {isHR ? '员工工资条管理' : '我的工资条'}
          </h1>
          <p className="text-gray-500 text-sm">
            {isHR
              ? '查看所有员工的工资条，管理确认状态和疑问反馈'
              : '查看历史月份工资条明细，确认无误后电子签收'}
          </p>
        </div>
        <Space wrap>
          <Tag color="default">未读 {filteredPayslips.filter((p) => p.status === 'unread').length}</Tag>
          <Tag color="blue">已读 {filteredPayslips.filter((p) => p.status === 'read').length}</Tag>
          <Tag color="orange">有疑问 {filteredPayslips.filter((p) => p.status === 'questioned' || p.status === 'replied').length}</Tag>
          <Tag color="green">已确认 {filteredPayslips.filter((p) => p.status === 'confirmed').length}</Tag>
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Card className="!rounded-xl !shadow-md !border-0 hover:!shadow-lg transition-all h-full">
            <Statistic
              title={
                <span className="text-gray-500 flex items-center gap-2 text-sm">
                  <FileTextOutlined /> 工资条数
                </span>
              }
              value={statistics.total}
              suffix="条"
              valueStyle={{ color: '#1e3a5f', fontWeight: 700, fontSize: 28 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="!rounded-xl !shadow-md !border-0 hover:!shadow-lg transition-all h-full">
            <Statistic
              title={
                <span className="text-gray-500 flex items-center gap-2 text-sm">
                  <PercentageOutlined /> 已确认率
                </span>
              }
              value={statistics.confirmRate}
              suffix="%"
              valueStyle={{ color: '#16a34a', fontWeight: 700, fontSize: 28 }}
              formatter={(v) => <span>{Number(v).toFixed(1)}</span>}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card
            className="!rounded-xl !shadow-md !border-0 hover:!shadow-lg transition-all h-full"
            style={{ background: 'linear-gradient(135deg, #fef9e7 0%, #fdf2d0 100%)' }}
          >
            <Statistic
              title={
                <span className="text-gray-600 flex items-center gap-2 text-sm">
                  <DollarOutlined /> 平均实发
                </span>
              }
              value={statistics.avgNet}
              prefix="¥"
              valueStyle={{ color: '#c9a961', fontWeight: 900, fontSize: 26 }}
              formatter={(v) => <span>{Number(v).toLocaleString()}</span>}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="!rounded-xl !shadow-md !border-0 hover:!shadow-lg transition-all h-full">
            <Statistic
              title={
                <span className="text-gray-500 flex items-center gap-2 text-sm">
                  <ClockCircleOutlined /> 待确认数
                </span>
              }
              value={statistics.pending}
              suffix="条"
              valueStyle={{ color: '#f97316', fontWeight: 700, fontSize: 28 }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        className="!rounded-xl !shadow-md !border-0"
        title={
          <div className="flex items-center gap-2 font-semibold text-[#1e3a5f]">
            <TeamOutlined />
            筛选条件
          </div>
        }
      >
        <Space wrap size="large">
          <div>
            <label className="text-sm text-gray-500 block mb-1">月份范围</label>
            <RangePicker
              picker="month"
              value={monthRange}
              onChange={(dates) => setMonthRange(dates as [Dayjs | null, Dayjs | null] | null)}
              style={{ width: 280 }}
            />
          </div>
          {isHR && (
            <div>
              <label className="text-sm text-gray-500 block mb-1">部门</label>
              <Select
                placeholder="筛选部门"
                allowClear
                style={{ width: 180 }}
                value={deptFilter}
                onChange={setDeptFilter}
                options={departments.map((d) => ({ label: d, value: d }))}
              />
            </div>
          )}
          <div>
            <label className="text-sm text-gray-500 block mb-1">状态</label>
            <Select
              placeholder="筛选状态"
              allowClear
              style={{ width: 150 }}
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as Payslip['status'] | undefined)}
              options={[
                { label: '未读', value: 'unread' },
                { label: '已读', value: 'read' },
                { label: '有疑问', value: 'questioned' },
                { label: '已回复', value: 'replied' },
                { label: '已确认', value: 'confirmed' },
              ]}
            />
          </div>
          {isHR && (
            <div style={{ flex: 1, minWidth: 220 }}>
              <label className="text-sm text-gray-500 block mb-1">搜索</label>
              <Input
                placeholder="搜索姓名/工号"
                allowClear
                prefix={<SearchOutlined />}
                onChange={(e) => setSearchText(e.target.value)}
                style={{ width: '100%', maxWidth: 300 }}
              />
            </div>
          )}
          <div className="flex items-end">
            <Button
              onClick={() => {
                setSearchText('');
                setDeptFilter(undefined);
                setStatusFilter(undefined);
                setMonthRange(null);
              }}
            >
              重置筛选
            </Button>
          </div>
        </Space>
      </Card>

      {filteredPayslips.length === 0 ? (
        <Card className="!rounded-xl !shadow-md !border-0">
          <Empty description="暂无工资条数据" />
        </Card>
      ) : (
        <Row gutter={[20, 20]}>
          {filteredPayslips.map((p) => {
            const stCfg = STATUS_CONFIG[p.status];
            const gross = getGrossAmount(p);
            const deduction = getDeductionAmount(p);
            const net = getNetAmount(p);
            return (
              <Col xs={24} sm={12} lg={8} xl={6} key={p.id}>
                <Card
                  className="!rounded-xl !shadow-md hover:!shadow-xl transition-all !border-0 overflow-hidden group"
                  styles={{ body: { padding: 0 } }}
                >
                  <div
                    className="px-5 py-4 flex items-center justify-between"
                    style={{
                      background: `linear-gradient(135deg, ${stCfg.bgColor} 0%, white 100%)`,
                      borderLeft: `4px solid ${
                        p.status === 'confirmed'
                          ? '#16a34a'
                          : p.status === 'questioned' || p.status === 'replied'
                          ? '#f97316'
                          : p.status === 'read'
                          ? '#3b82f6'
                          : '#9ca3af'
                      }`,
                    }}
                  >
                    <div>
                      <div className="text-2xl font-black text-[#1e3a5f]">
                        {p.month}
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        发放日：每月28日
                      </div>
                    </div>
                    <Tag color={stCfg.color as any} className="!text-sm !px-3 !py-1 !rounded-full !font-medium">
                      {stCfg.text}
                    </Tag>
                  </div>

                  {isHR && (
                    <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/50">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1e3a5f] to-[#c9a961] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {(p.employeeName || '?').charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-800 truncate">
                            {p.employeeName || '-'}
                          </div>
                          <div className="text-xs text-gray-400 truncate">
                            <span className="font-mono">{p.employeeNo || '-'}</span>
                            {p.department && (
                              <>
                                <span className="mx-1">·</span>
                                <span>{p.department}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="px-5 py-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">应发合计</span>
                      <span className="font-semibold text-[#1e3a5f]">
                        {formatAmount(gross)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">扣除合计</span>
                      <span className="font-semibold text-red-500">
                        -{formatAmount(deduction)}
                      </span>
                    </div>
                    <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm font-medium text-gray-600">实发金额</span>
                      <span className="text-2xl font-black text-[#c9a961] tracking-tight">
                        {formatAmount(net)}
                      </span>
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-gray-50/70 border-t border-gray-100 flex items-center gap-2 flex-wrap">
                    <Button
                      type="primary"
                      size="middle"
                      icon={<EyeOutlined />}
                      className="!bg-gradient-to-r !from-[#1e3a5f] !to-[#2a4d7a] flex-1"
                      onClick={() => handleViewDetail(p)}
                    >
                      查看详情
                    </Button>
                    {!isHR && (
                      <Tooltip title={p.status === 'questioned' ? '存在疑问的工资条无法确认' : ''}>
                        <Button
                          type="primary"
                          size="middle"
                          icon={<CheckCircleOutlined />}
                          danger={false}
                          className="!bg-green-600 hover:!bg-green-700 flex-1"
                          disabled={p.status === 'questioned' || p.status === 'confirmed'}
                          onClick={() => handleViewDetail(p)}
                        >
                          {p.status === 'confirmed' ? '已确认' : '确认签收'}
                        </Button>
                      </Tooltip>
                    )}
                    {!isHR && (
                      <Tooltip title="对工资条有疑问，需要反馈">
                        <Button
                          size="middle"
                          icon={<QuestionCircleOutlined />}
                          className="flex-1 !text-orange-600 !border-orange-300 hover:!border-orange-500 hover:!bg-orange-50"
                          onClick={() => handleOpenQuestion(p)}
                        >
                          疑问反馈
                        </Button>
                      </Tooltip>
                    )}
                  </div>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      <Modal
        title={
          <div className="flex items-center gap-2">
            <QuestionCircleOutlined className="text-orange-500" />
            <span className="font-semibold">工资条疑问反馈</span>
          </div>
        }
        open={questionModalOpen}
        onOk={handleSubmitQuestion}
        onCancel={() => setQuestionModalOpen(false)}
        okText="提交反馈"
        cancelText="取消"
        okButtonProps={{ className: '!bg-orange-500 hover:!bg-orange-600' }}
        width={520}
      >
        <div className="mb-4 text-sm text-gray-500 bg-orange-50 p-3 rounded-lg">
          请详细描述您对 <span className="font-semibold text-orange-600">{currentPayslip?.month}</span> 工资条的疑问，HR团队会尽快回复您。
        </div>
        <Form form={form} layout="vertical">
          <Form.Item
            label="疑问内容"
            name="question"
            rules={[{ required: true, message: '请输入疑问内容' }, { min: 5, message: '疑问内容至少5个字' }]}
          >
            <TextArea
              rows={4}
              placeholder="请详细描述您的疑问，例如：加班费计算有误、考勤扣款不清楚等..."
              showCount
              maxLength={500}
            />
          </Form.Item>
          <Form.Item label="上传截图（可选）">
            <Button icon={<UploadOutlined />} className="w-full">
              点击上传相关截图
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
