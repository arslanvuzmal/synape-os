# Stage 1: Build & Requirements
FROM python:3.11-slim-bullseye AS builder
WORKDIR /app
RUN apt-get update && apt-get install -y gcc libpq-dev && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip wheel --no-cache-dir --no-deps --wheel-dir /usr/src/app/wheels -r requirements.txt

# Stage 2: Final Runtime
FROM python:3.11-slim-bullseye
# Create a non-root user for enterprise security
RUN useradd -m -s /bin/bash synapse_user
WORKDIR /app

# Install runtime dependencies (only what's necessary)
RUN apt-get update && apt-get install -y libpq-dev && rm -rf /var/lib/apt/lists/*

COPY --from=builder /usr/src/app/wheels /wheels
RUN pip install --no-cache /wheels/*

COPY . /app
RUN chown -R synapse_user:synapse_user /app
USER synapse_user

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
