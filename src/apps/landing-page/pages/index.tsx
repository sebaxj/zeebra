import axios from 'axios';
import { useEffect, useState } from 'react';
import styles from '../styles/Home.module.css';

function Home({ response: message }): JSX.Element {
  return <div>{message}</div>;
}

/**
 * Function to fetch data server side on render
 * @param {unknown} context - request context
 * @returns {props: {response: data: string}} return string data
 */
export async function getServerSideProps(context) {
  try {
    const res = await fetch(`http://localhost:8081`, {
      method: 'GET',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
    });
    const json = await res.json();
    const data = json.data.message;
    return {
      props: { response: data || 'No data' },
    };
  } catch (error: unknown) {
    console.log(error);
    return {
      props: { response: 'Bad' },
    };
  }
}

export default Home;
