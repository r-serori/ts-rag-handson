import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";

const client = new BedrockRuntimeClient({ region: "ap-northeast-1" });

/**
 * テキストを受け取り、ベクトル（数値の配列）を返す関数
 */
export async function getEmbedding(text: string): Promise<number[]> {
  // Titan Text Embeddings v2 を使用
  const modelId = "amazon.titan-embed-text-v2:0";

  const payload = {
    inputText: text,
    // v2は出力次元数を選べます。Pineconeの設定(1024)と合わせる必要があります。
    dimensions: 1024, 
    normalize: true
  };

  const command = new InvokeModelCommand({
    modelId: modelId,
    contentType: "application/json",
    accept: "application/json",
    body: JSON.stringify(payload),
  });

  const response = await client.send(command);
  const decodedBody = JSON.parse(new TextDecoder().decode(response.body));
  
  return decodedBody.embedding;
}

// このファイルを直接実行した時だけテスト動作させるコード
if (import.meta.url === `file://${process.argv[1]}`) {
  (async () => {
    console.log("🍎 「リンゴ」をベクトル化しています...");
    const vector = await getEmbedding("リンゴ");
    console.log(`次元数: ${vector.length}`); // 1024が表示されるはず
    console.log(`データ例: [${vector.slice(0, 3)}...]`);
  })();
}