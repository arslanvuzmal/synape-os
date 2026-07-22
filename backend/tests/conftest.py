import pytest
from unittest.mock import patch

@pytest.fixture(autouse=True)
def mock_llm_calls():
    """
    Mocks external LLM calls for all tests to ensure they run offline and instantly.
    """
    with patch("langchain_core.language_models.chat_models.BaseChatModel.invoke") as mock_invoke:
        # Return a mocked AIMessage
        from langchain_core.messages import AIMessage
        mock_invoke.return_value = AIMessage(content="Mocked LLM Response for testing")
        yield mock_invoke
