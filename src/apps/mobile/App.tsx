import React from 'react';
import { AuthProvider } from './auth/AuthProvider';
import Router from './components/Router';

function App(): JSX.Element {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}

export default App;
