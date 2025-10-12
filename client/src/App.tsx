import React, { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout, message } from 'antd';
import { useDispatch, useSelector } from 'react-redux';

import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';
import Dashboard from './pages/Dashboard';
import ContentGenerator from './pages/ContentGenerator';
import SocialAccounts from './pages/SocialAccounts';
import AIPersonality from './pages/AIPersonality';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import { AppDispatch, RootState } from './store';
import { initializeApp } from './store/slices/appSlice';

const { Content } = Layout;

// 声明全局类型
declare global {
  interface Window {
    electronAPI: {
      getAppVersion: () => Promise<string>;
      getAppPath: () => Promise<string>;
      onMenuAction: (callback: (event: any, action: string) => void) => void;
      removeAllListeners: (channel: string) => void;
    };
  }
}

const App: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { sidebarCollapsed } = useSelector((state: RootState) => state.app);

  useEffect(() => {
    // 初始化应用
    dispatch(initializeApp());

    // 监听菜单事件
    if (window.electronAPI) {
      window.electronAPI.onMenuAction((event, action) => {
        switch (action) {
          case 'menu-new-content':
            message.info('新建内容功能开发中...');
            break;
          case 'menu-import-config':
            message.info('导入配置功能开发中...');
            break;
          case 'menu-export-config':
            message.info('导出配置功能开发中...');
            break;
          case 'menu-about':
            message.info('AI Social Agent v1.0.0');
            break;
          default:
            break;
        }
      });
    }

    return () => {
      if (window.electronAPI) {
        window.electronAPI.removeAllListeners('menu-new-content');
        window.electronAPI.removeAllListeners('menu-import-config');
        window.electronAPI.removeAllListeners('menu-export-config');
        window.electronAPI.removeAllListeners('menu-about');
      }
    };
  }, [dispatch]);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sidebar />
      <Layout style={{ 
        marginLeft: sidebarCollapsed ? 80 : 240,
        transition: 'margin-left 0.2s'
      }}>
        <Header />
        <Content style={{ 
          padding: '24px',
          minHeight: 'calc(100vh - 64px)',
          backgroundColor: '#f0f2f5'
        }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/content" element={<ContentGenerator />} />
            <Route path="/accounts" element={<SocialAccounts />} />
            <Route path="/personality" element={<AIPersonality />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  );
};

export default App;
