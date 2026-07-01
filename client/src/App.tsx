import { Routes, Route } from 'react-router-dom';
import { ApolloClient, InMemoryCache, createHttpLink, from } from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import AuthCallback from './pages/AuthCallback';

const httpLink = createHttpLink({
  uri: import.meta.env.VITE_GRAPHQL_URL || 'http://localhost:4000/graphql',
});

function ApolloProviderWrapper({ children }: { children: React.ReactNode }) {
  const { accessToken, clearTokens } = useAuth();

  const authLink = setContext((_, { headers }) => {
    return {
      headers: {
        ...headers,
        authorization: accessToken ? `Bearer ${accessToken}` : '',
      }
    }
  });

  const handleUnauthorized = () => {
    console.error("Session expired! Clearing tokens.");
    if (clearTokens) clearTokens();
  };

  const errorLink = onError(({ graphQLErrors, networkError }: any) => {
    if (graphQLErrors) {
      for (let err of graphQLErrors) {
        if (err.extensions?.code === 'UNAUTHENTICATED') {
          handleUnauthorized();
        }
      }
    }
    if (networkError && (networkError as any).statusCode === 401) {
       handleUnauthorized();
    }
  });

  const client = new ApolloClient({
    link: from([errorLink, authLink, httpLink]),
    cache: new InMemoryCache(),
  });

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ApolloProviderWrapper>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </ApolloProviderWrapper>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
