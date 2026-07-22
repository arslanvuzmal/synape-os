import os
from openai import OpenAI

_client: OpenAI | None = None

DEFAULT_MODEL = os.environ.get("NVIDIA_MODEL", "deepseek-ai/deepseek-v4-flash")


def _get_client() -> OpenAI:
    global _client
    if _client is None:
        api_key = os.environ["NVIDIA_API_KEY"]
        _client = OpenAI(base_url="https://integrate.api.nvidia.com/v1", api_key=api_key)
    return _client


def call_llm(system: str, user: str, model: str = DEFAULT_MODEL) -> str:
    response = _get_client().chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    )
    # DeepSeek's NVIDIA-hosted models also return a separate `reasoning_content`
    # field with chain-of-thought text; only `content` is the actual answer.
    return response.choices[0].message.content
