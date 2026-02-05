import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";

// 1. クライアントの初期化
// Regionは東京 (ap-northeast-1) を指定します
const client = new BedrockRuntimeClient({ region: "ap-northeast-1" });

async function main() {
  // 2. モデルIDとプロンプトの準備
  // 今回は高速・安価な Claude 3 Haiku を使用します
  const modelId = "anthropic.claude-3-haiku-20240307-v1:0";
  const userMessage = "TypeScriptエンジニアに向けて、元気が出る言葉を一つください！";

  // 3. リクエストボディの作成 (Messages API形式)
  const payload = {
    anthropic_version: "bedrock-2023-05-31",
    max_tokens: 1000,
    messages: [
      { role: "user", content: userMessage }
    ],
  };

  try {
    console.log("🤖 AIに考えさせています...");

    // 4. コマンドの作成と送信
    const command = new InvokeModelCommand({
      modelId: modelId,
      contentType: "application/json",
      accept: "application/json",
      body: JSON.stringify(payload),
    });

    const response = await client.send(command);

    // 5. レスポンスの解析 (Uint8Array -> String -> JSON)
    const decodedResponseBody = new TextDecoder().decode(response.body);
    const responseBody = JSON.parse(decodedResponseBody);

    // 結果の出力
    console.log("-----------------------------------");
    console.log("AIの回答:", responseBody.content[0].text);
    console.log("-----------------------------------");

  } catch (error) {
    console.error("エラーが発生しました:", error);
  }
}

main();