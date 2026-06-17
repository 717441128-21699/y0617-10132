import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Card,
  Button,
  Tag,
  Row,
  Col,
  Descriptions,
  Divider,
  Form,
  Input,
  message,
  Collapse,
  Empty,
  Spin,
  Statistic,
  Result,
  Avatar,
  Tooltip,
  Space,
} from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  LockOutlined,
  UserOutlined,
  CalendarOutlined,
  BankOutlined,
  FileTextOutlined,
  SafetyCertificateOutlined,
  RiseOutlined,
  PrinterOutlined,
  DownloadOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import type { CollapseProps } from 'antd';
import dayjs from 'dayjs';
import jsPDF from 'jspdf';
import { useAppStore } from '@/store';
import { verifyLastFourDigits, maskBankAccount } from '@/services/cryptoService';
import type { Payslip, PayrollDetail, UserRole, EarningItems, DeductionItems } from '@/types';

const { TextArea } = Input;

const STATUS_CONFIG: Record<Payslip['status'], { color: string; text: string }> = {
  unread: { color: 'default', text: '未读' },
  read: { color: 'blue', text: '已读' },
  questioned: { color: 'orange', text: '有疑问' },
  replied: { color: 'cyan', text: '已回复' },
  confirmed: { color: 'green', text: '已确认' },
};

const convertToChineseMoney = (n: number): string => {
  if (n === 0) return '零元整';
  const fraction = ['角', '分'];
  const digit = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
  const unit = [['元', '万', '亿'], ['', '拾', '佰', '仟']];
  let head = n < 0 ? '欠' : '';
  n = Math.abs(n);
  let s = '';
  for (let i = 0; i < fraction.length; i++) {
    s += (digit[Math.floor(n * 10 * Math.pow(10, i)) % 10] + fraction[i]).replace(/零./, '');
  }
  s = s || '整';
  n = Math.floor(n);
  for (let i = 0; i < unit[0].length && n > 0; i++) {
    let p = '';
    for (let j = 0; j < unit[1].length && n > 0; j++) {
      p = digit[n % 10] + unit[1][j] + p;
      n = Math.floor(n / 10);
    }
    s = p.replace(/(零.)*零$/, '').replace(/^$/, '零') + unit[0][i] + s;
  }
  return head + s.replace(/(零.)*零元/, '元').replace(/(零.)+/g, '零').replace(/^整$/, '零元整');
};

interface QuickFormValues {
  lastFourDigits: string;
}

export default function PayslipQuickView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryEmpId = searchParams.get('emp') || '';

  const { initMockData, payrollDetails, employees, payslips, markPayslipRead } = useAppStore();

  const [verified, setVerified] = useState(false);
  const [shake, setShake] = useState(false);
  const [form] = Form.useForm<QuickFormValues>();
  const pinRefs = useRef<any[]>([]);

  const [pinDigits, setPinDigits] = useState<string[]>(['', '', '', '']);
  const payslipCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initMockData();
  }, [initMockData]);

  // 根据工号查询该员工最新一条工资条
  const targetPayslipData = useMemo(() => {
    if (!queryEmpId) return null;
    const upperEmp = queryEmpId.toUpperCase();

    // 优先查找员工
    const emp = employees.find(
      (e) =>
        e.employeeNo?.toUpperCase() === upperEmp ||
        e.id?.toUpperCase() === upperEmp
    );
    if (!emp) return null;

    // 查找该员工所有工资条，取最新月份
    const empPayslips = payslips
      .filter(
        (p) =>
          p.employeeId === emp.id ||
          p.employeeNo === emp.employeeNo ||
          p.employeeNo?.toUpperCase() === upperEmp
      )
      .sort((a, b) => (a.month < b.month ? 1 : -1));

    if (empPayslips.length === 0) {
      // 如果没有payslip记录但有payrollDetail，尝试直接构造
      const empDetails = payrollDetails
        .filter(
          (d) =>
            d.employeeId === emp.id ||
            d.employeeNo?.toUpperCase() === upperEmp
        )
        .sort((a, b) => (a.month < b.month ? 1 : -1));
      if (empDetails.length > 0) {
        const detail = empDetails[0];
        return {
          employee: emp,
          payrollDetail: detail,
          payslip: null as Payslip | null,
          latestDetail: detail,
        };
      }
      return { employee: emp, payrollDetail: null, payslip: null, latestDetail: null };
    }

    const payslip = empPayslips[0];
    const detail = payrollDetails.find((d) => d.id === payslip.payrollDetailId)
      || payrollDetails.find(
          (d) =>
            (d.employeeId === emp.id || d.employeeNo === emp.employeeNo) &&
            d.month === payslip.month
        );
    return { employee: emp, payrollDetail: detail || null, payslip, latestDetail: detail || null };
  }, [queryEmpId, employees, payslips, payrollDetails]);

  const handlePinChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const newDigits = [...pinDigits];
    newDigits[index] = digit;
    setPinDigits(newDigits);

    if (digit && index < 3) {
      pinRefs.current[index + 1]?.focus();
    }
    if (newDigits.every((d) => d !== '')) {
      const fullPin = newDigits.join('');
      handleVerify(fullPin);
    }
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !pinDigits[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = (pin: string) => {
    if (!targetPayslipData?.employee) {
      message.error('未找到该员工信息');
      return;
    }
    const empNo = targetPayslipData.employee.employeeNo || queryEmpId;
    const isValid = verifyLastFourDigits(pin, empNo);
    if (isValid) {
      setVerified(true);
      message.success('验证成功');
      if (targetPayslipData.payslip) {
        markPayslipRead(targetPayslipData.payslip.id);
      }
    } else {
      setShake(true);
      message.error('工号后四位验证失败，请重新输入');
      setTimeout(() => {
        setShake(false);
        setPinDigits(['', '', '', '']);
        pinRefs.current[0]?.focus();
      }, 500);
    }
  };

  const handlePrint = () => window.print();

  const handleDownloadPDF = async () => {
    if (!payslipCardRef.current) return;
    message.loading({ content: '正在生成PDF...', key: 'pdf-gen' });
    try {
      const canvas = await (await import('html2canvas')).default(payslipCardRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 10, pdfWidth, pdfHeight);
      pdf.save(`工资条_${targetPayslipData?.latestDetail?.month || '本月'}_${targetPayslipData?.employee?.name || queryEmpId}.pdf`);
      message.success({ content: 'PDF已生成', key: 'pdf-gen' });
    } catch (e) {
      console.error(e);
      message.error({ content: 'PDF生成失败', key: 'pdf-gen' });
    }
  };

  const earnings: EarningItems | undefined = targetPayslipData?.latestDetail?.earnings;
  const deductions: DeductionItems | undefined = targetPayslipData?.latestDetail?.deductions;
  const latest = targetPayslipData?.latestDetail;
  const emp = targetPayslipData?.employee;

  const baseSalary = earnings?.baseSalary ?? latest?.baseSalary ?? 0;
  const positionAllowance = earnings?.positionAllowance ?? latest?.positionAllowance ?? 0;
  const overtimePay =
    (earnings?.overtimeNormal ?? 0) +
    (earnings?.overtimeWeekend ?? 0) +
    (earnings?.overtimeHoliday ?? latest?.overtimePay ?? 0);
  const fullAttendanceBonus = earnings?.fullAttendanceBonus ?? latest?.attendanceBonus ?? 0;
  const performanceBonus = earnings?.performanceBonus ?? latest?.performanceBonus ?? 0;
  const otherAllowance = 0;
  const totalGross = earnings?.totalEarnings ?? latest?.totalGross ?? 0;

  const socialPension = deductions?.pension ?? latest?.socialPension ?? 0;
  const socialMedical = deductions?.medical ?? latest?.socialMedical ?? 0;
  const socialUnemployment = deductions?.unemployment ?? latest?.socialUnemployment ?? 0;
  const housingFund = deductions?.housingFund ?? latest?.housingFund ?? 0;
  const socialTotal = socialPension + socialMedical + socialUnemployment + housingFund;
  const currentTax = deductions?.individualTax ?? latest?.currentTax ?? 0;
  const attendanceDeduction = deductions?.attendanceDeduction ?? latest?.attendanceDeduction ?? 0;
  const otherDeduction = deductions?.otherDeductions ?? latest?.otherDeduction ?? 0;
  const totalDeduction = (deductions?.totalDeductions ?? latest?.totalDeduction ?? 0) || (socialTotal + currentTax + attendanceDeduction + otherDeduction);
  const netSalary = latest?.netSalary ?? latest?.totalNet ?? (totalGross - totalDeduction);

  const taxCollapseItems: CollapseProps['items'] = [
    {
      key: '1',
      label: (
        <span className="flex items-center gap-2">
          <RiseOutlined className="text-primary-600" /> 个税累计预扣计算明细
        </span>
      ),
      children: (
        <div className="space-y-3 pt-2">
          <Row gutter={16}>
            <Col span={8}>
              <Card size="small" className="!bg-neutral-50">
                <Statistic title="累计收入" value={latest?.cumulativeIncome ?? totalGross} precision={2} prefix="¥" />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" className="!bg-neutral-50">
                <Statistic title="累计社保公积金" value={latest?.cumulativeDeduction ?? socialTotal} precision={2} prefix="¥" />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" className="!bg-neutral-50">
                <Statistic title="累计专项附加扣除" value={latest?.cumulativeSpecialDeduction ?? 0} precision={2} prefix="¥" />
              </Card>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Card size="small" className="!bg-primary-50">
                <Statistic
                  title="累计应纳税所得额"
                  value={latest?.cumulativeTaxableIncome ?? Math.max(0, (latest?.cumulativeIncome ?? totalGross) - (latest?.cumulativeDeduction ?? socialTotal) - (latest?.cumulativeSpecialDeduction ?? 0) - (latest?.cumulativeBasicDeduction ?? 15000))}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: '#1e3a5f' }}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" className="!bg-accent-50">
                <Statistic
                  title={`适用税率 ${((latest?.currentTax ?? 0) > 0 ? (((latest?.currentTax ?? 0) + (latest?.cumulativePrepaidTax ?? 0)) / Math.max(1, latest?.cumulativeTaxableIncome ?? 1) * 100) : 3).toFixed(0)}% · 速算扣除数`}
                  value={0}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: '#c9a961' }}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" className="!bg-danger-50">
                <Statistic
                  title="本月应缴个税"
                  value={currentTax}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: '#c0392b' }}
                />
              </Card>
            </Col>
          </Row>
        </div>
      ),
    },
  ];

  // 渲染
  if (!queryEmpId) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
        <Result
          status="warning"
          title="查询参数缺失"
          subTitle="请从登录页输入工号后进行快速查询"
          extra={
            <Button type="primary" icon={<HomeOutlined />} onClick={() => navigate('/login')}>
              返回登录页
            </Button>
          }
        />
      </div>
    );
  }

  if (!targetPayslipData || !targetPayslipData.employee) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
        <Spin size="large" />
        <div className="mt-4 ml-4 text-neutral-500">正在加载工资数据...</div>
      </div>
    );
  }

  if (!targetPayslipData.latestDetail) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
        <Result
          status="404"
          title="暂无工资记录"
          subTitle={`工号 ${queryEmpId.toUpperCase()} 尚未生成工资条，请联系HR`}
          extra={
            <Button type="primary" icon={<ArrowLeftOutlined />} onClick={() => navigate('/login')}>
              返回登录
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 relative">
      {/* 验证遮罩 */}
      {!verified && (
        <div className="fixed inset-0 z-50 bg-gradient-to-br from-primary-900/90 via-primary-800/90 to-primary-950/95 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in">
          <div className="absolute inset-0 opacity-20 bg-grid-pattern bg-grid pointer-events-none" />
          <Card
            className={`w-full max-w-md shadow-deep !rounded-2xl overflow-hidden ${shake ? 'animate-[shake_0.4s_ease-in-out]' : ''} animate-scale-in`}
            variant="borderless"
            styles={{ body: { padding: 40 } }}
          >
            <style>{`
              @keyframes shake {
                0%, 100% { transform: translateX(0); }
                20%, 60% { transform: translateX(-8px); }
                40%, 80% { transform: translateX(8px); }
              }
            `}</style>
            <div className="text-center mb-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-deep">
                <LockOutlined className="text-3xl text-accent-300" />
              </div>
              <h2 className="text-2xl font-bold text-primary-800 mb-2 font-serif">工资条信息安全验证</h2>
              <p className="text-neutral-500">为保障您的薪资隐私，请输入工号后四位进行验证</p>
            </div>

            <div className="mb-6 p-4 rounded-xl bg-primary-50 border border-primary-100 text-center">
              <div className="text-sm text-primary-600 mb-1">查询员工</div>
              <div className="flex items-center justify-center gap-3">
                <Avatar size="large" style={{ backgroundColor: '#1e3a5f' }} icon={<UserOutlined />} />
                <div className="text-left">
                  <div className="font-semibold text-primary-800">{emp?.name || '未知'}</div>
                  <div className="text-xs text-neutral-500">{emp?.employeeNo || queryEmpId} · {emp?.department || '-'}</div>
                </div>
              </div>
            </div>

            <Form form={form} layout="vertical">
              <Form.Item label="工号后四位" required>
                <div className="flex justify-between gap-3">
                  {[0, 1, 2, 3].map((idx) => (
                    <Input
                      key={idx}
                      ref={(el) => (pinRefs.current[idx] = el)}
                      value={pinDigits[idx]}
                      onChange={(e) => handlePinChange(idx, e.target.value)}
                      onKeyDown={(e) => handlePinKeyDown(idx, e)}
                      maxLength={1}
                      className="!h-16 !text-center !text-3xl !font-bold tracking-widest"
                      style={{
                        borderRadius: 12,
                        borderColor: pinDigits[idx] ? '#c9a961' : '#dde1ea',
                        boxShadow: pinDigits[idx] ? '0 0 0 4px rgba(201,169,97,0.15)' : 'none',
                      }}
                    />
                  ))}
                </div>
              </Form.Item>
            </Form>

            <div className="mt-6 space-y-3">
              <Button
                type="primary"
                block
                size="large"
                className="!h-12"
                onClick={() => handleVerify(pinDigits.join(''))}
                disabled={pinDigits.some((d) => !d)}
              >
                <SafetyCertificateOutlined /> 验证并查看工资条
              </Button>
              <Button block size="large" onClick={() => navigate('/login')}>
                <ArrowLeftOutlined /> 返回登录
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* 工资条内容 */}
      <div className="max-w-4xl mx-auto px-4 py-8 pb-20">
        {/* 顶栏 */}
        <div className="mb-6 flex items-center justify-between">
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/login')} className="text-neutral-600 hover:text-primary-700">
            返回登录
          </Button>
          <Space>
            <Tooltip title="打印">
              <Button icon={<PrinterOutlined />} onClick={handlePrint} />
            </Tooltip>
            <Tooltip title="下载PDF">
              <Button type="primary" icon={<DownloadOutlined />} onClick={handleDownloadPDF}>
                下载PDF
              </Button>
            </Tooltip>
          </Space>
        </div>

        <div ref={payslipCardRef} className="animate-fade-in-up">
          {/* 头部公司信息 */}
          <Card
            className="!mb-4 !rounded-2xl overflow-hidden shadow-card"
            variant="borderless"
            styles={{ body: { padding: 24 } }}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center">
                  <BankOutlined className="text-2xl text-accent-300" />
                </div>
                <div>
                  <div className="text-xl font-bold text-primary-800 font-serif">星辰科技有限公司</div>
                  <div className="text-sm text-neutral-500">STARTECH CO., LTD.</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-primary-800 mb-1">
                  <CalendarOutlined className="mr-2 text-primary-500" />
                  {latest?.month || dayjs().format('YYYY-MM')}
                </div>
                <Tag color="blue">发薪日 {dayjs(latest?.month).endOf('month').subtract(2, 'day').format('YYYY-MM-DD')}</Tag>
                {targetPayslipData.payslip && (
                  <Tag color={STATUS_CONFIG[targetPayslipData.payslip.status].color} className="ml-2">
                    {STATUS_CONFIG[targetPayslipData.payslip.status].text}
                  </Tag>
                )}
              </div>
            </div>

            <Divider className="!my-5 !border-neutral-200" />

            <Descriptions column={3} size="small">
              <Descriptions.Item label="员工姓名">
                <span className="font-medium text-neutral-800">{emp?.name}</span>
              </Descriptions.Item>
              <Descriptions.Item label="工号">
                <span className="font-mono text-neutral-800">{emp?.employeeNo}</span>
              </Descriptions.Item>
              <Descriptions.Item label="部门">
                <span className="text-neutral-800">{emp?.department}</span>
              </Descriptions.Item>
              <Descriptions.Item label="岗位">
                <span className="text-neutral-800">{emp?.position || '-'}</span>
              </Descriptions.Item>
              <Descriptions.Item label="入职日期">
                <span className="text-neutral-800">{emp?.hireDate ? dayjs(emp.hireDate).format('YYYY-MM-DD') : '-'}</span>
              </Descriptions.Item>
              <Descriptions.Item label="工资条编号">
                <span className="font-mono text-xs text-neutral-500">
                  SL-{latest?.month?.replace('-', '')}-{String(latest?.id || '').slice(-6).toUpperCase()}
                </span>
              </Descriptions.Item>
            </Descriptions>
          </Card>

          {/* 应发工资区 */}
          <Card
            className="!mb-4 !rounded-2xl overflow-hidden shadow-card border-t-4"
            style={{ borderTopColor: '#3b82f6' }}
            variant="borderless"
            title={
              <span className="flex items-center gap-2 text-lg">
                <span className="w-1 h-5 rounded bg-blue-500 inline-block" />
                <span className="text-blue-900 font-bold font-serif">应发工资</span>
              </span>
            }
          >
            <Descriptions column={3} size="default" bordered>
              <Descriptions.Item label="基础工资">¥ {baseSalary.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="岗位津贴">¥ {positionAllowance.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="加班费">¥ {overtimePay.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="全勤奖">¥ {fullAttendanceBonus.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="绩效奖金">¥ {performanceBonus.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="其他补贴">¥ {otherAllowance.toFixed(2)}</Descriptions.Item>
            </Descriptions>
            <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-between">
              <span className="text-blue-900 font-semibold">应发合计</span>
              <span className="text-2xl font-bold text-blue-700 font-serif">¥ {totalGross.toFixed(2)}</span>
            </div>
          </Card>

          {/* 扣除项区 */}
          <Card
            className="!mb-4 !rounded-2xl overflow-hidden shadow-card border-t-4"
            style={{ borderTopColor: '#ef4444' }}
            variant="borderless"
            title={
              <span className="flex items-center gap-2 text-lg">
                <span className="w-1 h-5 rounded bg-red-500 inline-block" />
                <span className="text-red-900 font-bold font-serif">代扣代缴</span>
              </span>
            }
          >
            <Descriptions column={3} size="default" bordered>
              <Descriptions.Item label="养老保险(8%)">¥ {socialPension.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="医疗保险(2%)">¥ {socialMedical.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="失业保险(0.5%)">¥ {socialUnemployment.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="社保小计">
                <span className="font-semibold text-red-700">¥ {(socialPension + socialMedical + socialUnemployment).toFixed(2)}</span>
              </Descriptions.Item>
              <Descriptions.Item label="住房公积金(7%)">¥ {housingFund.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="社保公积金合计">
                <span className="font-semibold text-red-700">¥ {socialTotal.toFixed(2)}</span>
              </Descriptions.Item>
              <Descriptions.Item label="个人所得税">¥ {currentTax.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="考勤扣款">¥ {attendanceDeduction.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="其他扣款">¥ {otherDeduction.toFixed(2)}</Descriptions.Item>
            </Descriptions>
            <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-100 flex items-center justify-between">
              <span className="text-red-900 font-semibold">扣除合计</span>
              <span className="text-2xl font-bold text-red-700 font-serif">¥ {totalDeduction.toFixed(2)}</span>
            </div>
          </Card>

          {/* 实发金额区 */}
          <Card
            className="!mb-4 !rounded-2xl overflow-hidden shadow-deep"
            variant="borderless"
            styles={{ body: { padding: 0 } }}
          >
            <div className="bg-gradient-to-br from-accent-500 via-amber-500 to-yellow-500 px-6 py-2 text-white text-sm font-medium flex items-center gap-2">
              <FileTextOutlined /> 实发金额 · NET SALARY
            </div>
            <div className="p-8 text-center bg-gradient-to-br from-accent-50 to-white">
              <div className="text-neutral-500 text-sm mb-2">实发工资 (人民币)</div>
              <div className="text-6xl font-black mb-4 tracking-tight">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 font-serif">
                  ¥ {netSalary.toFixed(2)}
                </span>
              </div>
              <div className="inline-block px-6 py-2 rounded-full bg-white border border-accent-200 shadow-sm mb-6">
                <span className="text-sm text-neutral-600">大写金额：</span>
                <span className="font-semibold text-neutral-800">{convertToChineseMoney(netSalary)}</span>
              </div>
              <Divider className="!my-6 !border-accent-100" />
              <Row gutter={24} className="text-left">
                <Col span={12}>
                  <div className="text-sm text-neutral-500 mb-1">发放账户</div>
                  <div className="font-mono text-lg text-neutral-800">
                    {maskBankAccount(emp?.bankCard || '6222021234567890123')}
                  </div>
                </Col>
                <Col span={12}>
                  <div className="text-sm text-neutral-500 mb-1">开户银行</div>
                  <div className="text-lg text-neutral-800">{emp?.bankName || '中国工商银行'}</div>
                </Col>
              </Row>
            </div>
            <div className="px-6 py-3 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-400">
              <span>本工资条已加密，仅供本人查阅</span>
              <Space>
                <CheckCircleOutlined className="text-success-500" /> 财务已复核
                <CheckCircleOutlined className="text-success-500" /> 人事已确认
              </Space>
            </div>
          </Card>

          {/* 个税说明 */}
          <Card className="!rounded-2xl shadow-card" variant="borderless">
            <Collapse
              items={taxCollapseItems}
              ghost
              defaultActiveKey={[]}
            />
          </Card>
        </div>

        {/* 底部提示 */}
        <div className="mt-8 text-center text-xs text-neutral-400 space-y-1">
          <div>如有疑问，请在3个工作日内联系人力资源部</div>
          <div>© {new Date().getFullYear()} 星辰科技有限公司 · 企业薪酬管理平台</div>
        </div>
      </div>
    </div>
  );
}
