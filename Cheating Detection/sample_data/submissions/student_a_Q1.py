# Question 1: Sum of Array Elements
def sum_array(arr):
    total = 0
    for val in arr:
        total += val
    return total

if __name__ == "__main__":
    print(sum_array([1, 2, 3, 4, 5]))
