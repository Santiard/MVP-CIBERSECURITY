import React from 'react';
import Layout from '../components/Layout';
import EvaluationsTable from '../components/EvaluationsTable';
import EvaluatorDashboard from '../components/EvaluatorDashboard';
import { getCurrentRole } from '../utils/auth';

const EvaluationsPage: React.FC = () => {
  const role = getCurrentRole();
  const isEvaluator = role === 'evaluator';
  const isAdmin = role === 'admin';

  return (
    <Layout>
      <div style={{ padding: 24 }}>
        <h2 style={{ marginTop: 0, marginBottom: 24 }}>
          {isAdmin ? 'Gestión de Evaluaciones' : 'Mis Evaluaciones'}
        </h2>
        {isEvaluator ? <EvaluatorDashboard /> : <EvaluationsTable />}
      </div>
    </Layout>
  );
};

export default EvaluationsPage;
