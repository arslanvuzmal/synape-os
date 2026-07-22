import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  thresholds: {
    http_req_duration: ['p(95)<200'], // 95% of requests must complete below 200ms
    http_req_failed: ['rate<0.01'],   // Error rate must be less than 1%
  },
};

export default function () {
  // Simulating the high-density API poll
  const res = http.get('http://localhost:8000/api/v1/tasks/test-job-id');
  check(res, {
    'status is 200': (r) => r.status === 200,
  });
  sleep(1);
}
