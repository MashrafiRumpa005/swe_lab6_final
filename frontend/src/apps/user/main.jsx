import React from 'react';
import ReactDOM from 'react-dom/client';
import UserApp from './UserApp';
import '../../styles.css';
import '../../styles/login.css';
import '../../styles/signup.css';
import '../../styles/about.css';
import '../../styles/issue_feed.css';
import '../../styles/lost_found.css';
import '../../theme.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <UserApp />
);
