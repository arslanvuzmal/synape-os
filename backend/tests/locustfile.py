from locust import HttpUser, task, between
import json

class SynapseLoadTestUser(HttpUser):
    wait_time = between(1, 5) # Simulate user wait time

    @task(3)
    def trigger_agent_workflow(self):
        """
        Simulates a user submitting a heavy task payload.
        Since it's an asynchronous 202 endpoint, it should handle thousands of concurrent requests.
        """
        payload = {
            "task_description": "Analyze this massive dataset and generate a report.",
            "metadata": {"source": "load_test"}
        }
        
        with self.client.post("/api/v1/tasks", json=payload, catch_response=True) as response:
            if response.status_code == 202:
                response.success()
            else:
                response.failure(f"Failed to submit task: {response.status_code}")

    @task(1)
    def poll_task_status(self):
        """
        Simulates the frontend polling for task completion.
        """
        # In a real test, you would store the job_id from the post response
        # and poll it here.
        job_id = "test-uuid-for-polling"
        self.client.get(f"/api/v1/tasks/{job_id}", name="/api/v1/tasks/[id]")
