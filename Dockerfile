# Use official lightweight Python image
FROM python:3.12-slim

# Prevent Python from writing .pyc files and enable unbuffered logging
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PORT=3000

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy and install python dependencies
COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# Copy project files
COPY . /app/

# Collect static files into staticfiles directory
RUN python manage.py collectstatic --noinput

# Expose port (default 3000)
EXPOSE 3000

# Start Gunicorn on 0.0.0.0 with the specified PORT
CMD exec gunicorn dukaansaathi.wsgi:application --bind 0.0.0.0:${PORT:-3000} --workers 3 --timeout 120
