import { Pinecone, PineconeRecord } from '@pinecone-database/pinecone';
import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { getEmbedding } from './embedding'; // 先ほどのファイルをインポート
import 'dotenv/config';

// PineconeとBedrockのクライアント初期化
const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });
const bedrockClient = new BedrockRuntimeClient({ region: "ap-northeast-1" });

// 1. 独自の知識データ（ここを書き換えれば何でも覚えられます）
const documents = [
  { id: "doc1", text: "株式会社SeroriHandsonのコアタイムは11:00-15:00です。フルフレックス制を採用しています。" },
  { id: "doc2", text: "オフィスにはフリードリンクがあり、特に「伝説のバナナジュース」が人気です。" },
  { id: "doc3", text: "PC支給制度では、MacBook Pro M3 Max が全エンジニアに支給されます。" },
];

// メイン処理
async function main() {
  const index = pc.index({ name: "rag-handson" });

  console.log("📦 1. データをベクトル化してPineconeに保存中...");
  
  // データをベクトル化してPinecone用の形式に変換
  const records = await Promise.all(documents.map(async (doc) => {
    const vector = await getEmbedding(doc.text);
    return {
      id: doc.id,
      values: vector,
      metadata: { text: doc.text } // 元のテキストもメタデータとして保存
    };
  }));

  // PineconeにUpsert (保存/更新)
  await index.upsert({ records });
  console.log("✅ 保存完了！データ反映まで少し待ちます...\n");

  // 2秒待機 (ハンズオン用のおまじない。実際には不要)
  await new Promise(resolve => setTimeout(resolve, 2000));

  // ---------------------------------------------------------

  const queryText = "エンジニアに支給されるPCのスペックは？";
  console.log(`🔍 2. 質問: 「${queryText}」`);

  // 質問文をベクトル化
  const queryVector = await getEmbedding(queryText);

  // Pineconeから似ている情報を検索
  const searchResponse = await index.query({
    vector: queryVector,
    topK: 1, // 最も似ている1件だけ取得
    includeMetadata: true
  });

  if (searchResponse.matches.length > 0) {
    const context = searchResponse.matches[0].metadata?.text;
    console.log(`📄 検索された社内情報: ${context}`);
    
    // ---------------------------------------------------------
    
    console.log("\n🤖 3. AIが回答を生成中...");

    // 検索結果を含めたプロンプトを作成
    const prompt = `
以下の「社内情報」を元に、ユーザーの質問に答えてください。情報がない場合は「わかりません」と答えてください。

【社内情報】
${context}

【ユーザーの質問】
${queryText}
`;

    // Bedrock (Claude 3 Haiku) に投げる
    const command = new InvokeModelCommand({
      modelId: "anthropic.claude-3-haiku-20240307-v1:0",
      contentType: "application/json",
      accept: "application/json",
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 500,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.0, // 社内ドキュメントのようなRAGでは
      }),
    });

    const response = await bedrockClient.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));

    console.log("-----------------------------------");
    console.log("AIの回答:", responseBody.content[0].text);
    console.log("-----------------------------------");

  } else {
    console.log("関連する情報が見つかりませんでした。");
  }
}

main();
