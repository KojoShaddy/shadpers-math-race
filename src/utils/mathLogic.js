export const generateProblem = (topic) => {
  let num1, num2, answer, operatorSymbol;

  switch (topic) {
    case 'Addition':
      num1 = Math.floor(Math.random() * 50) + 1;
      num2 = Math.floor(Math.random() * 50) + 1;
      answer = num1 + num2;
      operatorSymbol = '+';
      break;
    case 'Subtraction':
      num1 = Math.floor(Math.random() * 50) + 20;
      num2 = Math.floor(Math.random() * 20) + 1;
      answer = num1 - num2;
      operatorSymbol = '-';
      break;
    case 'Multiplication':
      num1 = Math.floor(Math.random() * 12) + 2;
      num2 = Math.floor(Math.random() * 12) + 2;
      answer = num1 * num2;
      operatorSymbol = '×';
      break;
    case 'Division':
      num2 = Math.floor(Math.random() * 11) + 2;
      answer = Math.floor(Math.random() * 12) + 2;
      num1 = num2 * answer;
      operatorSymbol = '÷';
      break;
    default:
      num1 = Math.floor(Math.random() * 10) + 1;
      num2 = Math.floor(Math.random() * 10) + 1;
      answer = num1 + num2;
      operatorSymbol = '+';
  }

  return {
    question: `${num1} ${operatorSymbol} ${num2} = ?`,
    answer: answer
  };
};
