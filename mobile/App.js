/**
 * ================================================================================
 * APP.JS - Mobile App Entry Point
 * ================================================================================
 * 
 * Componente raiz do aplicativo React Native.
 * 
 * ESTRUTURA DO APP:
 * - Dashboard: Visualização principal com último log e gráfico
 * - Config: Tela para ajustar o threshold
 * - History: Histórico completo de logs
 * 
 * AUTOR: Mobile App UFSC
 * ================================================================================
 */

import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Provider as PaperProvider, DefaultTheme, Appbar, BottomNavigation } from 'react-native-paper';

// Importa as telas
import DashboardScreen from './src/screens/DashboardScreen';
import ConfigScreen from './src/screens/ConfigScreen';
import HistoryScreen from './src/screens/HistoryScreen';

/**
 * Tema customizado do app
 */
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#4CAF50',
    accent: '#2196F3',
    background: '#F5F5F5',
    surface: '#FFFFFF',
    error: '#F44336',
    text: '#212121',
    disabled: '#9E9E9E',
    placeholder: '#757575',
  },
};

/**
 * Componente principal do app
 */
export default function App() {
  const [index, setIndex] = useState(0);
  
  /**
   * Define as rotas da navegação inferior
   */
  const [routes] = useState([
    { key: 'dashboard', title: 'Dashboard', focusedIcon: 'view-dashboard', unfocusedIcon: 'view-dashboard-outline' },
    { key: 'config', title: 'Configuração', focusedIcon: 'cog', unfocusedIcon: 'cog-outline' },
    { key: 'history', title: 'Histórico', focusedIcon: 'history', unfocusedIcon: 'history' },
  ]);
  
  /**
   * Renderiza a cena correspondente à rota selecionada
   */
  const renderScene = BottomNavigation.SceneMap({
    dashboard: DashboardScreen,
    config: ConfigScreen,
    history: HistoryScreen,
  });
  
  return (
    <PaperProvider theme={theme}>
      <View style={styles.container}>
        <StatusBar style="light" backgroundColor="#388E3C" />
        
        {/* Header do app */}
        <Appbar.Header style={styles.header}>
          <Appbar.Content 
            title="Moisture Controller" 
            titleStyle={styles.headerTitle}
          />
        </Appbar.Header>
        
        {/* Navegação por abas */}
        <BottomNavigation
          navigationState={{ index, routes }}
          onIndexChange={setIndex}
          renderScene={renderScene}
          barStyle={styles.bottomNav}
        />
      </View>
    </PaperProvider>
  );
}

/**
 * Estilos do componente
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#4CAF50',
    elevation: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  bottomNav: {
    backgroundColor: '#FFFFFF',
  },
});
