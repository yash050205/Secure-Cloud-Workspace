/*import logo from './logo.svg';
import './App.css';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <img src={logo} className="App-logo" alt="logo" />
        <p>
          Edit <code>src/App.js</code> and save to reload.
        </p>
        <a
          className="App-link"
          href="https://reactjs.org"
          target="_blank"
          rel="noopener noreferrer"
        >
          Learn React
        </a>
      </header>
    </div>
  );
}

export default App;*/

import React from 'react';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import Dashboard from './Dashboard'; // Importing the new component

function App() {
  return (
    <Authenticator>
      {({ signOut, user }) => (
        // Passing the user data and sign-out function into the Dashboard
        <Dashboard user={user} signOut={signOut} /> 
      )}
    </Authenticator>
  );
}

export default App;
