import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider, App as AntdApp } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import App from './App';
import { useAppStore } from './store';
import './index.css';

dayjs.locale('zh-cn');

const PRIMARY_COLOR = '#1e3a5f';

function RootInitializer() {
  const initMockData = useAppStore((s) => s.initMockData);
  useEffect(() => {
    initMockData();
  }, [initMockData]);
  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: PRIMARY_COLOR,
          colorInfo: PRIMARY_COLOR,
          colorLink: PRIMARY_COLOR,
          colorLinkActive: '#335c90',
          colorLinkHover: '#335c90',
          borderRadius: 8,
          fontFamily:
            '"Noto Sans SC", Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        },
        components: {
          Layout: {
            headerBg: '#ffffff',
            siderBg: '#ffffff',
            bodyBg: '#f8f9fb',
          },
          Menu: {
            itemBg: 'transparent',
            itemSelectedBg: 'rgba(30,58,95,0.08)',
            itemSelectedColor: PRIMARY_COLOR,
            itemHoverBg: 'rgba(30,58,95,0.04)',
            itemActiveBg: 'rgba(30,58,95,0.08)',
          },
          Button: {
            colorPrimary: PRIMARY_COLOR,
            algorithm: true,
          },
          Tabs: {
            itemSelectedColor: PRIMARY_COLOR,
            inkBarColor: PRIMARY_COLOR,
            itemHoverColor: '#335c90',
          },
          Card: {
            headerBg: '#ffffff',
          },
        },
      }}
    >
      <AntdApp>
        <RootInitializer />
        <App />
      </AntdApp>
    </ConfigProvider>
  </StrictMode>,
);
